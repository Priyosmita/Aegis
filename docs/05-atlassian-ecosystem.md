# 05 — Atlassian Ecosystem Deep-Dive Guide

> **Audience:** Experienced full-stack/systems engineers new to Atlassian Cloud & Forge infrastructure. Explains Atlassian-specific models accurately without oversimplifying software engineering fundamentals.

## 1. Platform Architecture Mental Model

Atlassian Cloud is a multi-tenant SaaS suite where each customer organization operates one or more **Sites** (e.g., `meridianpay.atlassian.net`, uniquely identified by a `cloudId`). Products (**Jira Software**, **Jira Service Management**, **Confluence**) share an identity layer (**Atlassian Accounts**, identified by opaque `accountId` strings — never rely on email as an immutable primary key!) and a unified cross-product context layer (**Teamwork Graph**).

**Atlassian Forge** is Atlassian's serverless, hosted app platform. Think of a Forge app as:
- **Declared in `manifest.yml`:** Extension points (`modules`), serverless functions (`function`), static frontend bundles (`resources`), OAuth 2.0 `permissions.scopes`, and `app.runtime`.
- **Executed on Atlassian Infrastructure:** Node.js 26.x (`arm64`) isolated functions with zero customer-managed servers, automatic OAuth token handling, and per-installation isolated storage (`Forge SQL`, `Forge KVS`).
- **Embedded in Product Chrome:** Custom UI apps are static SPAs served by Atlassian's CDN inside sandboxed `<iframe>`s, communicating with Forge backend functions over an authenticated RPC bridge (`@forge/bridge` `invoke()`).

## 2. Product Surfaces Relevant to AEGIS

| Product / Platform | Core Data Structures | AEGIS Integration Pattern |
| :--- | :--- | :--- |
| **Jira Software** | Projects, Issues (Work Items), Issue Types, Statuses (with `statusCategory`: `new`/`indeterminate`/`done`), Issue Links (`Blocks`, `Depends on`, etc.), Fix Versions (Releases), Transitions, Workflows. | Primary governed system: `jira:globalPage`, `jira:issuePanel`, Jira REST v3, Jira product triggers, P1 `jira:workflowValidator`. |
| **Jira Service Management (JSM)** | Shares Jira issue engine + Request Types, Incidents, SLAs, Change Requests, Assets. | Incident-closure and change-approval policies work natively on JSM issues via Jira REST v3. |
| **Confluence** | Spaces, Pages (versioned integers, ADF/Storage body), Content Properties. | P1 Policy-source backing via Confluence REST v2 (`/wiki/api/v2/pages`), `avi:confluence:updated:page` drift monitoring, optional `confluence:globalPage` via cross-product `compatibility`. |
| **Rovo Chat & Rovo Studio** | Enterprise AI assistant (`Rovo Chat`), custom agent builder (`Rovo Studio`), Forge-declared agents (`rovo:agent`), Forge-declared tools (`action`), and MCP server exposure (`rovo:mcp`). | AEGIS exposes deterministic tools via `action` wired to both `rovo:agent` (`aegis-guardian`) and `rovo:mcp` (`aegis-mcp-server`). |
| **Atlassian Automation** | No-code trigger/condition/action rules inside Jira/Confluence. | Out-of-band Automation mutations are observed by AEGIS Integrity Radar (Detective tier) and blocked if routed through a P1 workflow validator. |
| **Atlassian Guard** | Org-level security, DLP, connector controls, enhanced Rovo/MCP audit logs. | Complementary upstream identity/data security layer. |
| **Atlassian Teamwork Graph** | Cross-product GraphQL layer modeling relationships across Jira, Confluence, Goals, Teams, Services. | Preview API (`requestTeamworkGraph`); used strictly as **optional P1 enrichment**, never as P0 core dependency. |
| **Atlassian Design System (ADS)** | Design tokens (`--ds-surface`, `--ds-text`, etc.) synced via `view.theme.enable()`. | Custom UI calls `view.theme.enable()` to harmonize Light/Dark mode with Jira host chrome while maintaining AEGIS's Linear-inspired layout density. |

## 3. Authentication & Authorization: `asUser()` vs `asApp()`

This is the single most important Atlassian security concept for engineers new to Forge:

| Mode | SDK Call | Identity & Permissions | When AEGIS Uses It |
| :--- | :--- | :--- | :--- |
| **User Context (`asUser`)** | `api.asUser().requestJira(...)` | Acts on behalf of the currently logged-in user (or Rovo invoking user). Jira enforces **both** the app's OAuth scopes **and** the user's Jira project/issue permissions. | **Default for all interactive resolvers, Rovo actions, live evidence checks, and Jira transitions.** |
| **App Context (`asApp`)** | `api.asApp().requestJira(...)` | Acts as the Forge app service user. Has broad access across projects matching the app's scopes, **bypassing individual user issue permissions**. | **Strictly restricted to background triggers (`avi:jira:*`), scheduled reconciliation, and internal Forge SQL/KVS calls.** Data read via `asApp()` MUST NEVER be returned to a user without `asUser()` visibility filtering ([ADR-008](./decisions/ADR-008-permission-aware-graph-and-tenant-isolation.md)). |

**Trusted Context Derivation:** Every Forge resolver and Rovo action receives server-verified context (`req.context.accountId`, `req.context.cloudId`, `req.context.extension.issue.key`). **Never** accept `accountId`, `cloudId`, or `userRole` from frontend request arguments or LLM tool inputs.

## 4. Forge Runtime, Storage, and Execution Mechanics

- **Runtimes:** `nodejs22.x`, `nodejs24.x`, `nodejs26.x` (AEGIS already runs `nodejs26.x`, `arm64`).
- **Memory:** Default `512 MB`, configurable (`256`, `512`, `1024` MB).
- **Timeouts:**
  - UI Resolvers (`jira:globalPage`, `jira:issuePanel`): **25 seconds** hard cap.
  - Web Triggers & Rovo `action` handlers: **55 seconds** hard cap.
  - Async Events (`@forge/events`) & `scheduledTrigger`: **55s default, extendable up to 900s (15 min)** via `timeoutSeconds`.
- **Hosted Storage:**
  - **Forge SQL:** Managed MySQL/TiDB-compatible relational DB per install (128 MiB dev / 256 MiB staging / 1 GiB prod; JOINs supported; no FKs; 5s SELECT / 10s DML timeout; 16 MiB query memory; 62.5s/min cumulative budget).
  - **Forge KVS:** Key-value store per install (240 KiB max value, 500-char key, 1,000 RPS, 4,000 RPM per 10 KB block, transactions up to 25 ops).
- **Product Events:** Asynchronous, **at-least-once**, possibly out-of-order. Note specifically: Jira provides `avi:jira:created:issuelink` and `avi:jira:deleted:issuelink`, with **no** `avi:jira:updated:issuelink` event.

## 5. Cross-Product App Compatibility (Jira + Confluence)

- A Forge app targeting Jira + Confluence declares `compatibility` in `manifest.yml` with `jira` as the **required** product and `confluence` as an **optional** product on the same site.
- Installing into Jira works immediately even on sites without Confluence; Confluence policy integration activates gracefully when Confluence scopes/installation are enabled on the same site.

## 6. Key API Notes (2026 Current Endpoints)

- **Jira Search:** Use `POST /rest/api/3/search/jql` (or `GET /rest/api/3/search/jql`) with token-based pagination (`nextPageToken`), NOT the deprecated offset-based `/rest/api/3/search`!
- **Jira Transitions:** `GET /rest/api/3/issue/{key}/transitions` and `POST /rest/api/3/issue/{key}/transitions`.
- **Jira Permissions:** `GET /rest/api/3/mypermissions?issueKey=...&permissions=...`.
- **Confluence Pages (v2):** `GET /wiki/api/v2/pages/{id}` and `GET /wiki/api/v2/pages/{id}/versions` using cursor pagination (`cursor`) — never deprecated Confluence v1 `/wiki/rest/api/content` (returns 410 Gone on removed endpoints).
