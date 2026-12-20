# AEGIS — 2-Day Build Sprint Task Plan (`tasks.md`)

> **Sprint Window:** **Day 1 (Dec 19, 2026)** & **Day 2 (Dec 20, 2026)** — 2-day compressed build sprint (leaving Dec 21–22 for polish, fresh-site install, demo video, and Codegeist submission before **Dec 22, 12:00 PM PST**).
> **Architecture Reference:** [docs/07-system-architecture.md](./docs/07-system-architecture.md) · [docs/20-api-contracts.md](./docs/20-api-contracts.md) · [docs/28-demo-scenario.md](./docs/28-demo-scenario.md)
> **Registered Forge App ID (PRESERVE):** `ari:cloud:ecosystem::app/8189a387-d72a-4b40-99ab-79e594cb5ac4`

---

## Sprint Rules (How to Ship in 2 Days)

1. **Contract-First (First 90 Minutes):** Lock `src/shared/` types & Zod schemas first so Backend and Frontend build 100% in parallel with zero merge conflicts.
2. **P0 First, P1 Only After P0 Works Live:** Every task marked `[P0]` is mandatory for the live 15-step MeridianPay end-to-end flow. Tasks marked `[P1]` start ONLY after `[P0]` passes end-to-end on the live Jira dev site.
3. **Zero Mocks in Live Demo:** Backend executes real Jira REST v3 reads & transitions, real Forge SQL/KVS persistence, real approval invalidation, and real SHA-256 hash-chained ledger entries.
4. **Immediate Storage Gate:** Validate `@forge/sql` on the dev site in `BE-03`. If Forge SQL hits any provisioning friction, immediately activate the KVS fallback repository behind the exact same `src/domain/ports/` interfaces — do not lose >45 minutes debugging SQL provisioning.

---

## Day 1 — Shared Kickoff (Both Tracks, Hours 0–1.5)

- [x] **SH-01 `[P0]` Toolchain & Strict TypeScript Setup** *(~30m)*
  - Configure root `tsconfig.json`, `vitest.config.ts`, `eslint.config.mjs` (enforcing zero `@forge/*` imports inside `src/domain/**`), and npm scripts (`typecheck`, `test`, `build:ui`, `lint`).
  - Verify `npx @forge/cli lint` works locally without touching the registered App ID.
- [x] **SH-02 `[P0]` Shared Domain Contracts, Zod Schemas & MeridianPay Fixtures** *(~60m)*
  - Files: `src/shared/types/**`, `src/shared/schemas/**`, `src/shared/errors/**`, `src/shared/fixtures/meridianpay.ts`, `src/domain/ports/**`.
  - Lock canonical types for `GraphNode`, `GraphEdge`, `Provenance`, `Policy`, `PolicyExpr` (Kleene 3-valued), `SimulationResult`, `ActionRequest`, `ApprovalRecord`, `IntegrityFinding`, `RemediationPlan`, `LedgerEntry`, and `ApiResponse<T>`.
  - Export deterministic MeridianPay fixtures so Frontend can build all screens immediately while Backend wires live Jira + SQL.

---

## Backend Track (`src/` + `manifest.yml`)

### Day 1 — Core Engines, Storage & Jira Adapter

- [x] **BE-01 `[P0]` Pure Crypto & Hash-Chain Module** *(~1h)*
  - Files: `src/domain/crypto/canonical.ts`, `src/domain/crypto/fingerprints.ts`, `src/domain/crypto/hash-chain.ts`.
  - Implement key-sorted canonical JSON serialization, `computeActionFingerprint()`, `computeEvidenceFingerprint()`, and `computeLedgerEntryHash()` + `verifyHashChain()`.
  - Unit tests: key-order invariance + 1-byte tamper detection.
- [x] **BE-02 `[P0]` Pure Organizational Graph Engine** *(~1.5h)*
  - Files: `src/domain/graph/**`.
  - Implement bounded BFS/DFS traversal (`maxDepth <= 6`, `maxNodes <= 250`), reverse-dependency lookup, 3-color cycle detection, and staleness evaluation.
  - Unit + property tests (`fast-check`): cyclic graphs always terminate cleanly.
- [x] **BE-03 `[P0]` Persistence Layer: Forge SQL Migrations & Repositories + KVS Leases** *(~2h)*
  - Files: `src/adapters/storage-sql/**`, `src/adapters/storage-kvs/**`.
  - Create the 11 Forge SQL tables from [docs/09-data-architecture.md](./docs/09-data-architecture.md) (or activate KVS fallback if SQL provisioning blocks >45m).
  - Implement KVS execution leases (`lock:exec:<targetNodeId>`), idempotency keys (`idem:act:<hash>`), event dedupe (`evt:seen:<eventId>`), and per-actor rate limiter (`10 req/min`).
- [x] **BE-04 `[P0]` Pure 3-Valued Kleene Policy Engine + 5 Fintech Policy Templates** *(~2h)*
  - Files: `src/domain/policy/**`.
  - Implement recursive Kleene 3-valued evaluator (`TRUE`, `FALSE`, `UNKNOWN`) for all AST operators (`AND`, `OR`, `NOT`, `FIELD_EQUALS`, `FIELD_IN`, `HAS_LABEL`, `ALL_LINKED_MATCH`, `MIN_LINKED_COUNT`, `REQUIRES_INDEPENDENT_APPROVAL`, `EVIDENCE_FRESH_WITHIN`, `CONFLUENCE_POLICY_CURRENT`).
  - Enforce fail-closed `UNKNOWN` (`BLOCK` or `REVIEW`, NEVER `ALLOW`).
  - Ship 5 built-in MeridianPay templates (`POL-SEC-001`, `POL-QA-001`, `POL-SOD-001`, `POL-INC-001`, `POL-FRESH-001`).
  - Unit + property tests proving `UNKNOWN` never yields `ALLOW` for any `MANDATORY` policy.
- [x] **BE-05 `[P0]` Pure Butterfly Counterfactual Engine & Deterministic Remediation Planner** *(~2h)*
  - Files: `src/domain/butterfly/**`, `src/domain/remediation/**`.
  - Implement immutable copy-on-write state overlay (`beforeState` vs `afterState`), multi-hop impact propagation with explainable `impactPath`s, approval-invalidation detection, deterministic `riskScore`, and topologically ordered Remediation Planner (deepest blockers first, owner-attributed, zero illegal bypasses).
  - Unit tests with `Object.freeze()` inputs asserting zero mutation.
- [x] **BE-06 `[P0]` Jira REST API v3 Adapter & Incremental Graph Sync Service** *(~2h)*
  - Files: `src/adapters/jira/**`, `src/application/sync-service/**`.
  - Implement `asUser()` and `asApp()` wrappers for `POST /rest/api/3/search/jql` (token pagination), `GET /issue/{key}`, `GET/POST /issue/{key}/transitions`, `/issueLinks`, and `GET /rest/api/3/mypermissions`.
  - Implement batched `asUser()` visibility check for permission-aware node redaction (`RESTRICTED_DEPENDENCY`).
  - Normalize Jira issues, statuses (`statusCategory`), assignees, and links into `GraphNode` + `GraphEdge` with full `Provenance`.

### Day 2 — Action Gateway, Approvals, Radar, Ledger, Resolvers & P1 Differentiators

- [x] **BE-07 `[P0]` AuthZ / Redaction Guard, Approval Service (SoD) & Evidence Ledger Service** *(~2h)*
  - Files: `src/application/authz/**`, `src/application/approval-service/**`, `src/application/ledger-service/**`.
  - Derive `accountId` & `cloudId` strictly from Forge `req.context` (never client payload); bootstrap installing Jira admin as `GOVERNANCE_ADMIN`.
  - Enforce server-side Separation of Duties (`approverAccountId !== requesterAccountId`), role checks, pre-sign-off freshness validation, expiration, revocation, and `approval_evidence_refs` indexing.
  - Wire append-only hash-chained Evidence Ledger (`append`, `query`, `verifyChain`, `exportAudit` JSON/CSV with CSV formula-injection escaping).
- [x] **BE-08 `[P0]` Action Gateway (12-Stage Controlled Execution Lifecycle)** *(~2.5h)*
  - Files: `src/application/action-gateway/**`.
  - Implement `requestAction()` (fresh fetch → Butterfly → Policy → Verdict → `ActionRequest` + pending `ApprovalRecord`s → Ledger).
  - Implement `executeAction()` (idempotency check → KVS execution lease → synchronous live Jira refresh → recompute `evidenceFingerprint` → block & mark `STALE` on mismatch → `POST /transitions` → verify live Jira status → mark `CONSUMED` → Ledger).
  - Security tests: self-approval, parameter swap, replay, stale approval, prompt-injection rationale, concurrent lease collision.
- [x] **BE-09 `[P0]` Integrity Radar & Forge Event/Scheduled Triggers** *(~2h)*
  - Files: `src/application/integrity-radar/**`, `src/adapters/triggers/**`.
  - Handle `avi:jira:updated:issue`, `avi:jira:created:issue`, `avi:jira:created:issuelink`, `avi:jira:deleted:issuelink` with KVS event deduplication and live timestamp monotonicity check.
  - Reverse-dependency lookup (`approval_evidence_refs` + reverse BFS) → mark impacted approvals `STALE` → upsert deduplicated `IntegrityFinding` → append to Ledger.
  - Implement `scheduledTrigger` reconciliation + manual `runRadarScanNow` trigger.
- [x] **BE-10 `[P0]` UI Resolvers, Agent Simulation Harness, Demo Seeder Endpoint & P0 `manifest.yml`** *(~2h)*
  - Files: `src/adapters/resolvers/*.resolver.ts`, `src/application/rovo-tools/**`, `src/index.ts`, `manifest.yml`.
  - Wire all P0 resolvers from [docs/20-api-contracts.md](./docs/20-api-contracts.md) with strict Zod input validation.
  - Wire the 8 governance tool handlers (`aegis-inspect-graph`, `aegis-simulate-action`, `aegis-evaluate-policy`, `aegis-plan-remediation`, `aegis-explain-decision`, `aegis-list-findings`, `aegis-request-governed-action`, `aegis-execute-approved-action`) so they are immediately callable via the UI Agent Simulation Harness (and ready for `rovo:agent` / `rovo:mcp`).
  - Wire MeridianPay synthetic demo seeder (`seedDemoOrganization`) that dynamically discovers Jira project transition IDs.
  - Update `manifest.yml` (`jira:globalPage`, `jira:issuePanel`, `trigger`, `scheduledTrigger`, `memoryMB: 512`, P0 scopes `read:jira-work`, `write:jira-work`, `read:jira-user`, `storage:app`) and pass `npx @forge/cli lint`.
- [x] **BE-11 `[P0]` Automated 15-Step Flagship Integration Test** *(~1h)*
  - File: `tests/integration/meridianpay-flagship.test.ts`.
  - Automate the entire 15-step MeridianPay arc end-to-end against in-memory SQL/KVS + fake Jira adapter and verify green hash-chain integrity.
- [ ] **BE-12 `[P1]` Native Rovo Guardian (`rovo:agent`) + `rovo:mcp` Server** *(~2h — Start after P0 live gate)*
  - Files: `src/adapters/rovo/**`, `manifest.yml` (`app.rovo`, `rovo:agent`, `rovo:mcp`, 8 `action` modules).
  - Add LLM output sanitizer (`sanitizeForLlm`) wrapping untrusted Jira fields in explicit data delimiters + adversarial prompt-injection tests.
- [x] **BE-13 `[P1]` Confluence REST v2 Policy Drift, Policy Conflict Detector & Scenario Comparison** *(~2h — Stretch)*
  - Files: `src/adapters/confluence/**`, `src/domain/policy/conflicts.ts`, `src/domain/butterfly/compare.ts`.
  - Link policies to Confluence page versions (`/wiki/api/v2/pages/{id}`), monitor `avi:confluence:updated:page`, and expose conflict detection + 2–4 scenario Butterfly comparison.
- [ ] **BE-14 `[P1]` Optional `jira:workflowValidator` (Preview) & Teamwork Graph Enrichment** *(~1.5h — Stretch)*
  - Files: `src/adapters/validator/**`, `src/adapters/teamwork-graph/**`.
  - Add optional workflow validator checking for a valid non-stale AEGIS approval record; graceful fallback if unavailable.

---

## Frontend Track (`static/aegis-ui/`)

### Day 1 — Vite Shell, Design System & Core Visualization Views

- [x] **FE-01 `[P0]` Vite + React + TypeScript + Tailwind Custom UI Scaffold** *(~1.5h)*
  - Files: `static/aegis-ui/` (`vite.config.ts` with `base: './'`, `package.json`, `tsconfig.json`, `index.html`, `src/main.tsx`).
  - Initialize `@forge/bridge` `view.theme.enable()` before first render so Light/Dark mode syncs automatically with Jira `data-color-mode`.
  - Detect `view.getContext().moduleKey` to route cleanly between `GlobalAppShell` (`jira:globalPage`) and `IssuePanelApp` (`jira:issuePanel`).
  - Set up `@tanstack/react-query` + typed `invokeResolver<T>()` API client in `static/aegis-ui/src/api/`.
- [x] **FE-02 `[P0]` Linear-Grade Monochromatic Design System Primitives** *(~2h)*
  - Files: `static/aegis-ui/src/styles/tokens.css`, `static/aegis-ui/src/components/**`.
  - Build core primitives from [docs/23-design-system.md](./docs/23-design-system.md): `<VerdictPill />`, `<FingerprintChip />` (copyable truncated SHA-256), `<ProvenanceBadge />`, `<CoverageTierBadge />`, `<DataTable />` (dense, sortable, slide-over drawer), `<LoadingSkeleton />`, `<EmptyState />`, `<ErrorBanner />`, `<PermissionDeniedState />`.
  - Build collapsible sidebar navigation (`220px` / `56px` rail) with all 11 views, slim `48px` top context bar ("Scan Radar", live Sync status, Demo indicator), and `Esc` / `Cmd+K` keyboard shortcuts.
- [x] **FE-03 `[P0]` Contextual Jira Issue Panel (`jira:issuePanel`)** *(~1.5h)*
  - File: `static/aegis-ui/src/pages/IssuePanelView.tsx`.
  - Display live governance status for current issue (`ALLOW` / `REVIEW` / `BLOCK` / bright **`STALE`** banner), direct blockers & downstream dependents count, inline **Simulate Transition** & **Request Governed Transition** actions, and **"Open Full Analysis in AEGIS"** deep link (`router.navigate`).
  - Subscribe to `@forge/bridge` `events.on('JIRA_ISSUE_CHANGED')` for instant updates without polling.
- [x] **FE-04 `[P0]` Overview Dashboard** *(~1.5h)*
  - File: `static/aegis-ui/src/pages/OverviewPage.tsx`.
  - Render KPI strip (Open Critical Findings, Pending Approvals, Stale Approvals, Hash-Chain Integrity badge), Recent Governance Decisions feed, Quick Simulate issue jump bar, and Guided Onboarding / Demo Readiness banner.
- [x] **FE-05 `[P0]` Organizational Graph Explorer (`@xyflow/react`)** *(~2.5h)*
  - Files: `static/aegis-ui/src/components/GraphCanvas.tsx`, `static/aegis-ui/src/pages/GraphPage.tsx`.
  - Interactive monochromatic node-edge canvas showing `externalKey`, `projectKey` tag, `statusCategory` indicator, directional edges (`BLOCKS`, `DEPENDS_ON`, `GOVERNS`), depth slider (`1..6`), project filters, cycle warning overlay, redacted-node counter, and slide-over provenance inspector.
- [x] **FE-06 `[P0]` Simulation Lab (Butterfly Counterfactual Workbench)** *(~2.5h)*
  - File: `static/aegis-ui/src/pages/SimulationLabPage.tsx`.
  - Pick target issue + proposed Jira transition → run zero-mutation Butterfly simulation → split view with **Highlighted Impact Path Graph** (`before` vs `after`), **3-Valued Policy Breakdown** (`TRUE` / `FALSE` / `UNKNOWN` clauses), **Invalidated Approval warnings**, and **Ranked Remediation Plan** steps with owner attribution.

### Day 2 — Governance Workflows, Ledger, Agents, Demo Ops & Polish

- [x] **FE-07 `[P0]` Policy Studio (No-Code Rule Builder + Templates)** *(~2h)*
  - File: `static/aegis-ui/src/pages/PolicyStudioPage.tsx`.
  - Policy list (`DRAFT` / `PUBLISHED` / `SUPERSEDED`), 1-click activation for the 5 MeridianPay enterprise templates, clean No-Code AST rule builder + raw JSON AST tab, live **"Test Policy Against Issue"** dry-run button, and `GOVERNANCE_ADMIN` Publish action.
- [x] **FE-08 `[P0]` Action Gateway Console** *(~2h)*
  - File: `static/aegis-ui/src/pages/ActionGatewayPage.tsx`.
  - Submit governed transition requests, visualize the 12-stage execution pipeline, inspect `actionFingerprint` & `evidenceFingerprint`, and trigger synchronous **Execute Approved Action** (highlighting exact `H1 → H2` fingerprint mismatch + Remediation jump when blocked!).
- [x] **FE-09 `[P0]` Approval Center (Independent Sign-Off & Stale Invalidation)** *(~2h)*
  - File: `static/aegis-ui/src/pages/ApprovalCenterPage.tsx`.
  - Tabs: `Pending My Review`, `Approved`, `Stale / Invalidated`, `History`.
  - Full inline evidence inspector (Butterfly summary, policy versions, linked blocker states, fingerprints), Approve / Reject modal with mandatory rationale, clear Separation-of-Duties lock indicator when caller is the requester, and Revoke action.
- [x] **FE-10 `[P0]` Integrity Radar (Risk Inbox)** *(~1.5h)*
  - File: `static/aegis-ui/src/pages/IntegrityRadarPage.tsx`.
  - Filterable findings table (`STALE_APPROVAL`, `POLICY_VIOLATION`, `POLICY_DRIFT`, `ROGUE_AGENT_ATTEMPT`), **"Scan Now"** reconciliation button, side-drawer root-cause trace, Acknowledge button, and 1-click **"Inspect Blast Radius in Butterfly"** link.
- [x] **FE-11 `[P0]` Evidence Ledger & Hash-Chain Verifier** *(~1.5h)*
  - File: `static/aegis-ui/src/pages/EvidenceLedgerPage.tsx`.
  - Searchable/filterable timeline (by `correlationId`, issue key, `actorType`, `verdict`), expandable JSON proof drawer, live **"Verify Hash Chain"** diagnostic button (green/red integrity proof), and JSON/CSV download export.
- [x] **FE-12 `[P0]` Agents Console (Activity + Interactive Simulation Harness) & Settings / Demo Seeder** *(~2h)*
  - Files: `static/aegis-ui/src/pages/AgentsPage.tsx`, `static/aegis-ui/src/pages/SettingsPage.tsx`.
  - **Agents Page:** Governed agent activity table, honest visibility boundary banner, and **Interactive Agent Simulation Harness** allowing live invocation of all 8 Rovo/MCP tools + 1-click synthetic prompt-injection test.
  - **Settings Page:** Governance Role Assignments (`GOVERNANCE_ADMIN`, `SECURITY_REVIEWER`, `QA_APPROVER`, `RELEASE_APPROVER`, `AUDITOR`), retention & diagnostics panel, and **MeridianPay 1-Click Demo Seeder / Reset** card.
- [x] **FE-13 `[P1]` Integrations & 4-Tier Resource Coverage Map + P1 UI Polish** *(~2h — Start after P0 live gate; legacy `static/hello-world/` kept intact until `manifest.yml` points to `static/aegis-ui/dist` in `BE-10`)*
  - File: `static/aegis-ui/src/pages/IntegrationsPage.tsx`.
  - 4-Tier Coverage Map (`PREVENTIVE`, `DETECTIVE`, `ADVISORY`, `UNSUPPORTED`) per Jira project, Confluence policy linker UI in Policy Studio, Agent Pause kill switch, Side-by-Side Scenario Compare tab in Simulation Lab, and Light/Dark WCAG AA visual polish pass.
  - Remove legacy `static/hello-world/` once `static/aegis-ui/dist` is live and verified.

---

## End-of-Day-2 Joint Live Integration Gate (Mandatory)

- [ ] **INT-01 `[P0]` Deploy, Scope Upgrade & Live 15-Step MeridianPay Walkthrough** *(~2h)*
  - Run `npm run typecheck && npm run test && npm run build:ui && npx @forge/cli lint`.
  - Deploy to `development` and run `forge install --non-interactive --upgrade` for new P0 scopes.
  - Seed MeridianPay (`REL`, `PAY`, `INFRA`, `SEC`, `QA`) on live Jira dev site.
  - Execute all **15 steps** of [docs/28-demo-scenario.md](./docs/28-demo-scenario.md) live using 2 real Atlassian contributor accounts (`@ReleaseEngineer` + `@SecurityLead`) and verify:
    1. Real approval granted & bound to `(A1, H1)`.
    2. Real reopen of `SEC-42` flips approval to `STALE` in Radar, Approval Center, and `REL-101` Issue Panel.
    3. Agent execution attempt is synchronously `BLOCK`ed with `H2 != H1`, Butterfly blast radius, and Remediation Plan.
    4. Real resolution of `SEC-42` → fresh approval `(A1, H3)` → real Jira transition of `REL-101` to `Approved` → verified live state → Evidence Ledger **"Verify Hash Chain"** passes green.
  - Check `npx @forge/cli logs -e development --since 15m` for zero unhandled exceptions.
