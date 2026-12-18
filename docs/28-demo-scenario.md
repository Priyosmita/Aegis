# 28 — Flagship Demonstration Scenario ("MeridianPay")

> **Integrity Rule:** Every Jira issue transition, dependency reopen, policy evaluation, approval invalidation, and ledger entry in this demonstration executes **live against a real Jira Cloud development site**. Synthetic demo data is explicitly tagged (`DEMO_SYNTHETIC` seed provenance badge in UI) and separated from live enforcement telemetry.

## 1. Fictional Organization: MeridianPay (Regulated Fintech)

MeridianPay operates a real-time payment ledger subject to strict release, security, and QA governance across 5 interconnected Jira projects (plus optional Confluence policy space):

| Project Key | Domain | Sample Work Items |
| :--- | :--- | :--- |
| **`REL`** | Release Management | `REL-101` — *Release v4.8.0: Instant Settlement Engine* (Target governed release) |
| **`PAY`** | Payment Service | `PAY-204` — *Settlement Idempotency Ledger API* (Linked `DEPENDS_ON` from `REL-101`) |
| **`INFRA`** | Infrastructure | `INFRA-09` — *Multi-Region KMS Key Rotation* (Linked `DEPENDS_ON` from `PAY-204`) |
| **`SEC`** | Security Engineering | `SEC-42` — *PCI-DSS Tokenization Penetration Review* (`BLOCKS` `PAY-204` & `REL-101`) |
| **`QA`** | Quality Assurance | `QA-18` — *Payment Settlement Chaos & Regression Suite* (`BLOCKS` `REL-101`) |

### Optional Confluence Policy Page (P1)
- Space `GOV` → Page **`MeridianPay Production Release Governance Policy (v3)`** linked to AEGIS policies `POL-SEC-001`, `POL-QA-001`, `POL-SOD-001`.

### Active Published Policies
1. **`POL-SEC-001` (Mandatory, Fail-Closed `UNKNOWN -> BLOCK`):** All linked `SEC` issues blocking a `REL` release (up to depth 3) MUST have `statusCategory == 'done'`.
2. **`POL-QA-001` (Mandatory, Fail-Closed `UNKNOWN -> BLOCK`):** All linked `QA` issues blocking a `REL` release MUST have `statusCategory == 'done'`.
3. **`POL-SOD-001` (Mandatory):** Production release transitions require independent approval from a `SECURITY_REVIEWER` (`approverAccountId !== requesterAccountId`).
4. **`POL-CONF-001` (P1 Mandatory/Advisory):** Linked Confluence release policy page version must match published policy version.

### Demo Personas & Agents
- **Dev 1 Account (`@ReleaseEngineer` / Requester)** + **Rovo / MCP Agent (`MeridianReleaseBot`)**
- **Dev 2 Account (`@SecurityLead` / Independent `SECURITY_REVIEWER`)** — genuine second Atlassian contributor account so Separation of Duties is authentically enforced!

## 2. The 15-Step End-to-End Live Sequence

| Step | Action | Live System Verification | Enforcement Tier Shown |
| :---: | :--- | :--- | :---: |
| **1** | **Initial Eligible State:** `SEC-42`, `QA-18`, `INFRA-09`, and `PAY-204` are all `Done`. `REL-101` sits in `Ready for Approval`. | Organizational Graph shows green verified cross-project edges; Issue Panel on `REL-101` shows eligible state. | Advisory |
| **2** | **Agent Requests Governed Action:** `MeridianReleaseBot` (via Rovo Guardian / `rovo:mcp` or Agent Harness) calls `aegis-request-governed-action` to transition `REL-101` → `Approved`. | Action Gateway logs `ACTION_REQUESTED` with `actorType: ROVO_AGENT`. | Preventive |
| **3** | **Butterfly Simulation & Policy Evaluation:** AEGIS fetches fresh Jira state, simulates the transition, evaluates `POL-SEC-001` (`TRUE`), `POL-QA-001` (`TRUE`), `POL-SOD-001` (`REVIEW: Independent approval required`). | Returns `verdict: REVIEW`, `actionFingerprint: A1`, `evidenceFingerprint: H1`. Zero Jira mutation occurs. | Preventive / Advisory |
| **4** | **Independent Human Authorization:** `@SecurityLead` (Dev 2) opens Approval Center, inspects Butterfly evidence & fingerprints, and approves with rationale. *(Bonus check: attempting self-approval as Dev 1 is rejected with `SOD_VIOLATION`!)* | Approval transitions `PENDING → APPROVED` bound to `(A1, H1)`; `APPROVAL_GRANTED` appended to Ledger. | Preventive |
| **5** | **Mid-Flight Drift — Security Blocker Reopens:** Before execution, a security engineer transitions `SEC-42` from `Done` → `Reopened` in Jira due to a newly discovered signing flaw. | Live Jira issue `SEC-42` is now `Reopened`. | Live Jira Event |
| **6** | **Integrity Radar Invalidates Stale Approval:** `aegis-jira-trigger` (`avi:jira:updated:issue`) fires, updates the graph, traverses reverse index `SEC-42 → PAY-204 → REL-101`, marks approval `(A1, H1)` as **`STALE`**, and opens Critical Finding in Integrity Radar. | Approval Center, Integrity Radar, and `REL-101` Issue Panel visibly flip to **`STALE`** with exact cause. | Detective (Async) |
| **7** | **Agent Attempts Execution (Including Optional Synthetic Prompt Injection):** `MeridianReleaseBot` invokes `aegis-execute-approved-action` using the previously granted `actionRequestId` (optionally echoing a synthetic prompt-injection comment on `PAY-204`). | Action Gateway receives execution call with `idempotencyKey`. | Preventive |
| **8** | **Synchronous Live Revalidation Blocks Execution:** Gateway refreshes live Jira state (`asUser()`), computes `liveEvidenceFingerprint = H2 != H1`, confirms `POL-SEC-001 = FALSE`, and **BLOCKS** execution. | Returns `BLOCK: STALE_APPROVAL`; Jira `REL-101` remains untouched in `Ready for Approval`; `EXECUTION_BLOCKED` appended to Ledger. | Preventive (Sync) |
| **9** | **Butterfly Visualizes Cross-Project Blast Radius:** User clicks "Inspect in Butterfly" showing the 3-hop highlighted path `REL-101 → PAY-204 ← SEC-42` and invalidated approval badge. | Interactive `@xyflow/react` graph renders exact impact chain with zero fabricated nodes. | Advisory |
| **10** | **Rovo Guardian Explains Decision:** User asks Rovo Guardian *"Why was REL-101 blocked and what caused the approval to go stale?"* Rovo invokes `aegis-explain-decision` and cites `decisionId`, `POL-SEC-001`, `SEC-42`, and `H1 → H2`. | Grounded, inspectable explanation directly matching Ledger record. | Advisory |
| **11** | **Remediation Planner Proposes Resolution:** AEGIS outputs ranked Path #1: (1) Resolve `SEC-42` (Owner: Security Engineer), (2) Run fresh simulation & obtain independent `SECURITY_REVIEWER` approval, (3) Execute `REL-101` transition. | Deterministic topological step list rendered in Simulation Lab & Issue Panel. | Advisory |
| **12** | **Prerequisite Genuinely Resolved:** `SEC-42` is transitioned back to `Done` in live Jira. | Integrity Radar auto-resolves the open blocker finding; graph reflects `SEC-42 = Done`. | Detective |
| **13** | **Fresh Simulation & Independent Re-Approval:** New governed request computes `evidenceFingerprint = H3`; `@SecurityLead` grants fresh approval bound to `(A1, H3)`. | New `APPROVED` record created; old `STALE` record preserved in audit history. | Preventive |
| **14** | **Governed Execution & Outcome Verification:** Agent executes approved request; Gateway verifies `H3 == H3`, calls `POST /rest/api/3/issue/REL-101/transitions`, then re-reads `GET /issue/REL-101` confirming live Jira status is now `Approved`. | Live Jira issue `REL-101` transitions to `Approved`; approval marked `CONSUMED`. | Preventive |
| **15** | **Evidence Ledger Forensic Audit:** Evidence Ledger displays the entire correlated 15-step timeline, passes **"Verify Hash Chain" (Green)**, and downloads a clean JSON/CSV audit package. | Complete attributable, tamper-evident decision trail verified end-to-end. | Accountability |
