# 03 — Product Requirements Document (PRD)

## 1. Priority Tiers

- **P0 (Complete Working Governance Lifecycle):** Non-negotiable for Codegeist 2026 submission; powers the entire 15-step flagship demonstration live on Jira Cloud with zero mocks.
- **P1 (Advanced Hackathon Differentiation):** Planned from Day 1, validated early, implemented immediately once P0 passes end-to-end smoke testing. Targets Codegeist bonus prizes (`Best Rovo Agents`, `Best Atlassian MCP App`, optional `Teamwork Graph`).
- **P2 (Post-Hackathon Enterprise Roadmap):** Documented architecturally; explicitly deferred until after Codegeist submission.

## 2. Functional Requirements Matrix

| ID | Subsystem | Requirement | Priority | Acceptance Signal |
| :--- | :--- | :--- | :---: | :--- |
| **FR-01** | Forge Shell | Preserve registered App ID; expose `jira:globalPage` (11-section app) and `jira:issuePanel` (contextual issue view) from unified Vite/TS Custom UI bundle. | **P0** | Both modules render cleanly in Jira Cloud with `view.theme.enable()`. |
| **FR-02** | Graph Ingestion | Sync Jira projects, issues, statuses, assignees, issue links (`Blocks`, `Depends on`, `Relates`), and fixVersions via Jira REST API v3 (`/rest/api/3/search/jql`) into Organizational Graph with provenance metadata. | **P0** | Graph stores nodes/edges with `source`, `fetchedAt`, `status`, `freshness`. |
| **FR-03** | Graph Engine | Support bounded multi-hop BFS/DFS traversals, cycle detection, reverse-dependency lookups, and permission-aware redaction (`RESTRICTED_DEPENDENCY`). | **P0** | Unit + property tests verify cycle termination and restricted redaction. |
| **FR-04** | Butterfly Engine | Construct immutable hypothetical state overlay for proposed Jira transitions; compute direct/indirect impact, broken commitments, invalidated approvals, affected owners, missing evidence. | **P0** | Zero mutations to live Jira during simulation; explainable impact paths returned. |
| **FR-05** | Policy Engine | Evaluate versioned JSON AST policies with Kleene 3-valued logic (`TRUE`, `FALSE`, `UNKNOWN`); support `MANDATORY`/`ADVISORY`, `onUnknown` fail-closed defaults, templates, and no-code builder. | **P0** | Missing/stale evidence yields `UNKNOWN` and never silently `ALLOW`s. |
| **FR-06** | Action Gateway | Execute full lifecycle (`Request → AuthZ → Validate → Fresh Fetch → Simulate → Evaluate → Verdict → Approval → Live Revalidate → Execute Transition → Verify Outcome → Ledger`) with idempotency and lease locks. | **P0** | Reopened dependency triggers synchronous `BLOCK: STALE_APPROVAL` even before async trigger arrives. |
| **FR-07** | Approval Center | Support action-bound & evidence-bound approvals (`actionFingerprint`, `evidenceFingerprint`), server-enforced Separation of Duties (`approver !== requester`), TTL expiration, rejection with rationale, revocation, and stale state display. | **P0** | Self-approval rejected server-side; altered parameters rejected; expired approval rejected. |
| **FR-08** | Integrity Radar | Subscribe to Jira events (`updated:issue`, `created:issue`, `created:issuelink`, `deleted:issuelink`) + scheduled reconciliation; update graph, invalidate stale approvals, upsert deduplicated findings. | **P0** | Reopening `SEC-42` automatically marks `REL-101` approval `STALE` and opens Radar finding. |
| **FR-09** | Remediation Planner | Deterministic bounded search over failed predicates and missing prerequisites; propose ranked actionable steps with responsible owners and estimated resolution sequence. | **P0** | Returns concrete steps (e.g., "Resolve SEC-42 owned by @SecOwner → Re-request approval"). |
| **FR-10** | Evidence Ledger | Append-only hash-chained decision log capturing actor, actorType, operation, simulation summary, policy versions, fingerprints, approval history, execution outcome, correlationId; searchable UI + JSON/CSV export + chain verifier. | **P0** | `verifyLedgerIntegrity()` validates SHA-256 chain across full 15-step demo. |
| **FR-11** | Demo Seeder | One-click/scriptable MeridianPay Fintech demo environment generator (5 projects, cross-project links, policies, roles) with explicit synthetic data indicator. | **P0** | Reproducible demo reset in <60s on dev Jira site. |
| **FR-12** | Rovo Guardian & MCP | Expose 8 Zod-validated `action` modules via `rovo:agent` (`aegis-guardian`) AND `rovo:mcp` (`aegis-mcp-server`) with `app.rovo` metadata + built-in Agent Simulation Harness fallback. | **P1** | Rovo Chat / Studio invokes `simulate_action`, `request_governed_action`, `explain_decision`; blocked on stale state. |
| **FR-13** | Confluence Policies | Ingest Confluence pages via REST API v2 (`/wiki/api/v2/pages/{id}`), link policies to page version numbers, monitor `avi:confluence:updated:page` for policy drift, and support Rovo-assisted `DRAFT` rule extraction. | **P1** | Editing linked Confluence policy flags policy drift in Radar; Rovo drafts remain `DRAFT` until admin approves. |
| **FR-14** | Policy Conflict & Scenario Compare | Static conflict detector for overlapping mandatory policies + side-by-side Butterfly scenario comparison (Option A vs Option B). | **P1** | Detects contradictory scope rules and compares two candidate actions cleanly. |
| **FR-15** | Native Workflow Validator | Optional `jira:workflowValidator` (Preview) attached to release transition enforcing presence of valid non-stale AEGIS approval record. | **P1** | Direct Jira UI transition without valid AEGIS approval blocked on configured workflow. |
| **FR-16** | Teamwork Graph Enrichment | Optional read-only `requestTeamworkGraph` enrichment for cross-product context (with direct Jira/Confluence REST fallback). | **P1** | Graceful degradation if Teamwork Graph preview scope/API is unavailable. |
| **FR-17** | Enterprise Ops & Onboarding | Resource Coverage Map (4-tier badges), operational diagnostics, usage/quota view, retention settings, guided fresh-site onboarding wizard. | **P1** | Clear Preventive / Detective / Advisory / Unsupported visibility per project. |
| **FR-18** | External Enterprise Platform | Bitbucket/GitHub CI evidence, multi-platform agent registry, behavioral anomaly analytics, Marketplace licensing & AGC parity. | **P2** | Deferred post-Codegeist; interface hooks documented. |

## 3. Non-Functional Requirements

| Category | Target | Measurement |
| :--- | :--- | :--- |
| **Latency (Simulation & Policy Eval)** | Pure domain compute < 50ms; end-to-end resolver (with live Jira fetch) < 3s (well under Forge 25s cap) | Structured timing logs + Vitest benchmarks |
| **Determinism** | 100% reproducible verdicts, fingerprints, and impact paths for identical inputs | Property-based & golden-fixture tests |
| **Security & Tenant Isolation** | Zero cross-tenant leakage; zero restricted-issue disclosure; zero client-trusted identity | Threat model checklist ([22-security-threat-model.md](./22-security-threat-model.md)) |
| **Forge Quota Compliance** | SQL queries < 5s SELECT, < 16 MiB memory; KVS batched < 10 KB; runtime `512MB` | Quota tests & Forge Observability checks |
| **Accessibility & UX** | WCAG AA contrast in both Light and Dark themes; full keyboard navigation; zero layout jitter | Manual keyboard audit + visual polish pass |
| **Honest Capability Disclosure** | Zero false claims of universal interception, real-time trigger blocking, or certified compliance | Copy review across all UI views and docs |
