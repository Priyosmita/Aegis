# 31 — Production Readiness, Cost Discipline & Commercialization

## 1. Observability & Structured Diagnostics
- **Structured JSON Logging:** Every backend function logs `{ level, correlationId, cloudId, module, action, durationMs, verdict?, errorCode? }` — never raw Jira issue bodies, user emails, or tokens.
- **Operational Diagnostics UI (Settings → Diagnostics):** Displays last Jira sync timestamp, Forge SQL row/storage footprint estimate, recent trigger invocation health, and Ledger hash-chain verification status.

## 2. Forge Platform Cost & Quota Optimization
Aligned with Atlassian's Forge cost optimization principles:
- **Zero Polling:** Never poll Jira from Custom UI on intervals; use `@forge/bridge` `events.on('JIRA_ISSUE_CHANGED')`, TanStack Query `staleTime: 30_000`, and explicit user refresh / Forge product triggers.
- **Batched Jira Reads:** Fetch linked issues in 1 batched `POST /rest/api/3/search/jql` (`fields=summary,status,issuetype,priority,assignee,issuelinks,updated,labels`) instead of N+1 `/rest/api/3/issue/{key}` loops.
- **KVS Block Efficiency:** Keep KVS values `< 8 KiB` (1 billing unit per 10 KB block) and use KVS transactions (`<= 25 ops`) where atomic multi-key updates apply.
- **SQL Query Hygiene:** Indexed lookups only, `LIMIT <= 100`, strict pagination to keep cumulative query duration far below the 62.5s/min limit and dev storage well under 128 MiB.
- **Memory Sizing:** Use `memoryMB: 512` (Forge default) — sufficient for pure graph/Butterfly compute without paying for 1024 MB unnecessarily unless profiling proves need.

## 3. Data Privacy, Residency & Uninstall Lifecycle
- **Minimal Personal Data:** Store Atlassian `accountId` only (never store personal emails or sensitive profile attributes in SQL); resolve display names on-the-fly via Jira API or short-lived UI cache.
- **Data Residency:** 100% Forge-hosted ("Runs on Atlassian" — zero external egress!), inheriting Forge SQL / KVS site data residency automatically.
- **Retention & Pruning:** Admin-configurable retention (`90d` simulations, `365d` ledger) with audit export prior to cleanup.
- **Uninstall Behavior:** Hosted Forge SQL and KVS data follow Atlassian's hosted storage data lifecycle upon site uninstallation.

## 4. Fresh-Site Onboarding Flow
When installed on a brand-new Jira site:
1. Auto-bootstraps installing Jira admin (verified via `/rest/api/3/mypermissions?permissions=ADMINISTER`) as `GOVERNANCE_ADMIN`.
2. Presents a 4-step Guided Setup banner in Overview: (1) Select Governed Projects, (2) Run Initial Graph Sync, (3) Activate Starter Policy Templates (or Seed MeridianPay Demo), (4) Assign Independent Reviewer Roles.

## 5. Marketplace Commercialization Path (Post-Codegeist P2)
- **Packaging:** Runs-on-Atlassian Forge app eligible for Atlassian Marketplace paid-via-Atlassian licensing (`context.license.active`).
- **Enterprise Tiers:** Team (up to 5 projects, core P0/P1 governance) → Enterprise (multi-stage CAB approvals, Confluence policy suites, Bitbucket/GitHub CI evidence, SIEM audit export webhook, custom SLA retention).
