# 32 — Known Limitations & Honest Scope Boundaries

> **Core Principle:** Enterprise trust is built on precision and honesty. AEGIS never obscures platform constraints behind marketing language.

1. **No Universal Interception Layer Over Atlassian Cloud:**
   Forge does not allow an app to proxy or intercept arbitrary Jira REST API calls, UI field edits, or external agent traffic. Preventive enforcement applies strictly to (a) operations routed through AEGIS Action Gateway / Rovo Guardian / `rovo:mcp`, and (b) Jira workflow transitions where the optional P1 `jira:workflowValidator` is explicitly configured.
2. **Asynchronous Event Delivery Semantics:**
   Forge product triggers (`avi:jira:*`, `avi:confluence:*`) are asynchronous, at-least-once, and not guaranteed strictly FIFO. Integrity Radar is therefore classified as **Detective** governance. Synchronous **Preventive** safety against stale approvals is enforced by live Jira revalidation inside `ActionGateway.executeAction()`.
3. **No Native `avi:jira:updated:issuelink` Event:**
   Forge emits `created:issuelink` and `deleted:issuelink`, not link updates. Link tracking relies on create/delete triggers, parent `updated:issue` events, and scheduled reconciliation.
4. **Cross-System Execution Race Window (Residual Risk):**
   Jira Cloud REST API does not offer cross-issue atomic conditional transitions. A sub-second window exists between AEGIS's live Jira evidence `GET` and subsequent `POST /transitions`. AEGIS mitigates this via post-execution state verification and Integrity Radar, and discloses it openly in [22-security-threat-model.md](./22-security-threat-model.md).
5. **Preview Capabilities Not Trusted for P0 Critical Path:**
   `jira:workflowValidator` and the `Teamwork Graph API` are currently in Forge **Preview**. Both are strictly optional P1 enhancements with full P0 fallbacks.
6. **Forge SQL Availability & Constraints:**
   Forge SQL is unsupported in Atlassian Government Cloud (AGC), caps dev installs at 128 MiB, and does not enforce database-level foreign keys (enforced in AEGIS repository code instead).
7. **Limited Visibility into External Unmanaged Agents:**
   The `Agents` console tracks only agents invoking AEGIS's governed tools (`rovo:agent`, `rovo:mcp`, or Simulation Harness). External scripts calling Jira directly with personal API tokens are not attributable to an agent identity by AEGIS.
8. **Application-Layer Auditability (Not Certified Compliance):**
   AEGIS's Evidence Ledger provides SHA-256 hash-chained tamper evidence inside Forge SQL, not hardware WORM storage or certified SOC 2 / ISO 27001 / PCI-DSS compliance.
9. **Graph Traversal Bounds:**
   To guarantee deterministic latency within Forge's 25s UI resolver cap, graph traversals are bounded (`maxDepth <= 6`, `maxNodes <= 250`). Truncated graphs surface an explicit `truncated: true` warning and treat uninspected mandatory scope as `UNKNOWN` rather than silently passing.
