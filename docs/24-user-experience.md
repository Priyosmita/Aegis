# 24 — User Experience & Information Architecture

## 1. Embedded Forge Surfaces

AEGIS renders from a single Vite bundle (`static/aegis-ui/dist`) across two core Jira surfaces (and optional P1 Confluence surface):

1. **Jira Global Page (`jira:globalPage` — Full Enterprise Console):**
   - Collapsible left sidebar (`220px` expanded / `56px` icon rail) + slim top context bar (`48px` height: breadcrumb, live Sync status, active Demo/Org indicator, "Scan Radar" action, Theme/Help).
   - Main workspace viewport + optional right-side inspect drawer (`420px`) for inspecting nodes, policy ASTs, fingerprints, or ledger entries without losing page context.
2. **Jira Issue Panel (`jira:issuePanel` — Contextual Governance Card):**
   - Embedded directly on any Jira issue (e.g., `REL-101` or `SEC-42`).
   - Displays compact 4-part summary: (a) Live Governance Verdict & Active Approval state (including bright `STALE` warning banner if invalidated!), (b) Direct Blockers / Downstream Dependents count with quick links, (c) One-click **"Simulate Transition"** & **"Request Governed Transition"** actions, (d) **"Open Full Analysis in AEGIS"** deep link (`router.navigate` to Global Page).
3. **Confluence Global Page / Byline (P1 Optional):**
   - Shows which AEGIS policies reference the current Confluence page and whether the page version drifted ahead of published policies.

## 2. Global Page Information Architecture (11 Views)

| # | Nav Section | Primary Purpose | Key User Interactions |
| :-: | :--- | :--- | :--- |
| 1 | **Overview** | Executive & operational integrity pulse | KPI strip (Open Critical Findings, Pending Approvals, Stale Approvals, Ledger Integrity Verified), Recent Governance Timeline, Quick Simulate bar, One-click Demo Readiness banner (when demo mode active). |
| 2 | **Integrity Radar** | Continuous drift & Risk Inbox | Filterable findings table (`STALE_APPROVAL`, `POLICY_VIOLATION`, `POLICY_DRIFT`, `ROGUE_AGENT_ATTEMPT`), "Scan Now" reconciliation trigger, side-drawer root-cause trace, Acknowledge / Jump to Remediation. |
| 3 | **Organizational Graph** | Interactive cross-project dependency map | `@xyflow/react` canvas with project swimlanes/filters, node search, depth slider (`1..6`), highlight reverse-dependents, cycle warning overlay, restricted-node redaction counter, side inspector showing provenance & live refresh. |
| 4 | **Simulation Lab** | Butterfly Counterfactual Workbench | Pick target issue + proposed transition/action → Run zero-mutation simulation → Split view: **Interactive Impact Graph** (before/after delta highlighted) + **3-Valued Policy Breakdown** (`TRUE`/`FALSE`/`UNKNOWN`) + **Ranked Remediation Plan** + P1 Side-by-Side Scenario Comparison. |
| 5 | **Policy Studio** | Policy-as-Code Builder & Governance | Policy list (Draft / Published / Superseded), 5 one-click Enterprise Templates, **No-Code Visual Rule Builder** + raw JSON AST inspector, live Test-Against-Issue dry-run button, P1 Conflict Detector, Confluence page linker & Rovo Draft approval queue. |
| 6 | **Action Gateway** | Controlled Execution Queue & Inspector | Submit governed action requests, view 12-stage lifecycle pipeline progress bar, inspect `actionFingerprint` & `evidenceFingerprint`, trigger synchronous **Execute Approved Action** (with live revalidation diff display if blocked!). |
| 7 | **Approval Center** | Independent Reviewer Sign-Off Queue | Tabs (`Pending My Review`, `Approved`, `Stale / Invalidated`, `History`), full inline evidence inspector (simulation summary + policy versions + linked blocker statuses), Approve / Reject with mandatory rationale, server-enforced SoD indicator ("You requested this — independent reviewer required"), Revoke active approval. |
| 8 | **Agents** | Governed Agent Activity & Simulation Harness | Governed agent profiles (`AEGIS Guardian`, `MCP Release Agent`), attributable action history, Pause/Resume emergency kill switch, explicit Honesty Disclosure banner on visibility boundaries, AND **Interactive Agent Simulation Harness** (lets reviewers/judges invoke any of the 8 Rovo/MCP tools or run the synthetic prompt-injection test live!). |
| 9 | **Evidence Ledger** | Hash-Chained Forensic Audit Timeline | Filter by correlation ID, target issue, actor type, verdict; expandable full JSON proof drawer; **"Verify Hash Chain"** live diagnostic button; JSON & CSV audit export. |
| 10 | **Integrations** | Resource Coverage Map & Connectors | **Four-Tier Coverage Map** per Jira project (`PREVENTIVE` / `DETECTIVE` / `ADVISORY` / `UNSUPPORTED`), Jira sync controls, P1 Confluence space link, P1 `rovo:mcp` / `jira:workflowValidator` / Teamwork Graph status indicators. |
| 11 | **Settings** | Admin, Roles, Retention & Demo Ops | Governance Role Assignments (`GOVERNANCE_ADMIN`, `SECURITY_REVIEWER`, `QA_APPROVER`, `RELEASE_APPROVER`, `AUDITOR`), data retention settings, Forge quota/diagnostics panel, guided Onboarding checklist, and **MeridianPay Demo Seeder / Reset** panel. |

## 3. Flagship User Journey Ergonomics (Zero Friction for Judges)

- Every verdict pill links directly to the Evidence Ledger entry (`correlationId`).
- Every Stale Approval in Approval Center or Radar has a 1-click **"Inspect Blast Radius in Butterfly"** and **"View Remediation Plan"** button.
- Inside the Issue Panel on `REL-101`, judges immediately see live status (`APPROVED` → flips to `STALE` when `SEC-42` reopens → flips to `EXECUTED & VERIFIED` after remediation) without hunting through menus.
