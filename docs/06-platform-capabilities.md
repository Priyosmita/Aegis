# 06 — Platform Capability Matrix & Scope Plan

> **Authoritative Role:** Tracks every Atlassian Forge, Jira, Confluence, Rovo, and Teamwork Graph capability AEGIS depends on, classified strictly as **Verified (GA)**, **Preview (Contingency Required)**, **Untested on Dev Site**, or **Unsupported**. Last verified: **2026-12-18**.

## 1. Platform Capability Matrix

| Capability / Module | Official Status | Dev-Site Status | Governance Tier | Usage in AEGIS | Fallback / Contingency |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `jira:issuePanel` (Custom UI) | **Verified (GA)** | Deployed (template) | Advisory / Preventive UI | Contextual issue governance panel | N/A (core GA) |
| `jira:globalPage` (Custom UI) | **Verified (GA)** | Untested (P0 Day 1) | Full App Shell | 11-section enterprise governance console | N/A (core GA) |
| `nodejs26.x` (`arm64`, `512MB`) | **Verified (GA)** | Active (`256MB`) | Runtime | Backend resolvers, engines, triggers | Fall back to `nodejs24.x` if any package incompatibility arises |
| Jira REST API v3 (`/search/jql`, `/issue`, `/transitions`, `/issueLinks`, `/mypermissions`) | **Verified (GA)** | Partial (`read:jira-work`) | Preventive & Detective | Graph sync, live evidence refresh, governed transitions | N/A (core GA) |
| Forge Product Triggers (`avi:jira:updated:issue`, `created:issue`, `created:issuelink`, `deleted:issuelink`) | **Verified (GA)** | Untested (P0 Day 1) | Detective (Async) | Incremental graph updates & Integrity Radar invalidation | Scheduled reconciliation trigger + synchronous execution-time live revalidation |
| `scheduledTrigger` (`fiveMinute` / `hour`) | **Verified (GA)** | Untested (P0 Day 1) | Detective (Async) | Periodic drift reconciliation & stale approval sweep | Manual "Sync & Scan Now" button in Integrity Radar UI |
| `@forge/events` (Async Queue) | **Verified (GA)** | Untested | Background Compute | Batch sync / heavy graph rebuilds (up to 900s timeout) | Paginated synchronous sync in smaller chunks for demo scale |
| Forge SQL (`@forge/sql`) | **Verified (Hosted)** | Untested (P0 Day 1 check!) | Persistence | Relational graph, policies, approvals, findings, hash-chained ledger | **Fallback:** Forge KVS + Custom Entities behind identical Repository interfaces ([ADR-001](./decisions/ADR-001-hybrid-persistence-forge-sql-kvs.md)) |
| Forge KVS (`@forge/kvs`) | **Verified (GA)** | Untested | Coordination | Idempotency keys, execution leases, sync watermarks | N/A (core GA) |
| `view.theme.enable()` (`@forge/bridge`) | **Verified (GA)** | Untested | UX | Sync Custom UI Light/Dark mode with Jira | Default clean dark/light manual toggle |
| `rovo:agent` + `action` | **Verified (GA/Rovo)** | Untested (requires Rovo on site) | Advisory / Preventive (via Gateway) | Native Rovo Guardian conversational governance | Built-in **Agent Simulation Harness** in AEGIS `Agents` tab invoking identical backend tool handlers |
| `rovo:mcp` (max 1 per app + `app.rovo`) | **Verified (Rovo MCP)** | Untested (P1 Day 2 check) | Preventive (via Gateway) | Exposes AEGIS 8 governance tools to Rovo Studio & external MCP clients | Same 8 tools callable via `rovo:agent` and Agent Simulation Harness |
| Confluence REST API v2 (`/wiki/api/v2/pages`, `/versions`) + `avi:confluence:updated:page` | **Verified (GA)** | Untested (needs Confluence on site) | Detective (Policy Drift) | Link policies to live Confluence policy page versions | Policies work standalone in Policy Studio with optional Confluence URL reference |
| Cross-Product Compatibility (`jira` required + `confluence` optional) | **Verified (GA)** | Untested (P1 check) | Multi-product | Optional Confluence policy view alongside Jira | Keep Jira-only manifest if Confluence isn't provisioned on dev site |
| `jira:workflowValidator` (Lambda / Expression) | **Preview** | Untested (P1 check) | Preventive (Workflow-bound) | Blocks direct Jira UI transitions without valid non-stale AEGIS approval | P0 does NOT rely on it; Action Gateway enforces Preventive tier directly |
| Teamwork Graph API (`requestTeamworkGraph`) | **Preview** | Untested (P1 check) | Advisory Enrichment | Optional cross-product stakeholder/context enrichment | Direct Jira REST v3 + Confluence REST v2 adapters (primary always) |
| `avi:jira:updated:issuelink` | **Unsupported** | N/A | N/A | Does not exist in Forge | Listen to `created:issuelink`, `deleted:issuelink`, and `updated:issue` |
| Global API / Network Interception of arbitrary Jira REST calls | **Unsupported** | N/A | **Unsupported** | Platform does not offer universal pre-mutation hooks | Explicitly disclosed in Coverage Map & docs ([ADR-004](./decisions/ADR-004-four-tier-governance-boundaries.md)) |
| Forge SQL in Atlassian Government Cloud (AGC) | **Unsupported** | N/A | N/A | Not needed for Codegeist 2026 standard cloud site | Documented in [32-known-limitations.md](./32-known-limitations.md) |

## 2. Least-Privilege OAuth Scope Plan

Scopes are phased strictly by priority so we never over-request permissions:

### P0 Required Scopes
- `read:jira-work` — Read projects, issues, links, transitions, versions, and caller permissions (`/mypermissions`).
- `write:jira-work` — Execute governed Jira issue transitions (`POST /rest/api/3/issue/{key}/transitions`) and create authorized remediation tasks / governance comments.
- `read:jira-user` — Resolve display names/avatars for responsible owners and reviewers (no PII stored beyond `accountId` + cached display label).
- `storage:app` — Required for Forge KVS and Forge SQL hosted storage.

### P1 Optional Scopes (Added Only When P1 Modules Activate)
- `read:page:confluence` — Read linked Confluence policy pages and version history via Confluence REST v2.
- `read:space:confluence` — List spaces for Policy Studio Confluence picker.
- Teamwork Graph read scope(s) — Added only after verifying exact current scope string via `forge lint` and official Teamwork Graph docs.

> **Upgrade Rule:** Any change to `permissions.scopes` requires `forge deploy` followed by `forge install --non-interactive --upgrade --site <site> --product jira -e <env>`.

## 3. Day-1 Feasibility Verification Checklist (Before Heavy Coding)

Run these 4 quick checks on the dev site at the start of implementation:
1. Confirm Forge CLI access (`npx @forge/cli --version` or global `forge --version`) and active login.
2. Confirm Forge SQL provisioning works on the dev site (`@forge/sql` smoke migration).
3. Confirm whether the dev site has **Confluence** and **Rovo** entitlements active.
4. Confirm whether target demo projects are **company-managed** or **team-managed** (matters for P1 `jira:workflowValidator`).
