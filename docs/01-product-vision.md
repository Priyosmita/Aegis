# 01 — Product Vision

## 1. Core Positioning

**AEGIS** is the organizational governance and execution safety layer for humans, automations, and autonomous AI agents operating inside Atlassian Cloud.

> **Product Philosophy:** *Understand the consequences before acting. Keep organizational commitments valid as conditions change.*

Traditional IAM and Jira permissions answer a static binary question: *"Does Principal X have technical permission to mutate Resource Y?"* That model breaks down in interconnected organizations — especially when autonomous AI agents operate at machine speed under valid user permissions.

AEGIS answers the operational governance question: *"Given the live cross-project dependency graph, published organizational policies, fresh verified evidence, and separation-of-duties constraints — is this specific proposed action safe and authorized right now, and do our previously granted approvals still hold?"*

## 2. The Closed-Loop Governance Lifecycle

AEGIS differentiates itself by unifying seven capabilities into one deterministic loop:

1. **Organizational Context (Graph):** Verified, provenance-tracked relationships across Jira projects, releases, security tasks, QA gates, and Confluence policies.
2. **Counterfactual Simulation (Butterfly):** Dry-run consequence analysis before mutating live state.
3. **Deterministic Policy Evaluation (Policy Engine):** Kleene 3-valued logic (`TRUE` / `FALSE` / `UNKNOWN`) over versioned policy ASTs — zero LLM authorization authority.
4. **Controlled Execution (Action Gateway):** Fresh live evidence revalidation, action-bound approvals, execution leases, and verified post-mutation state.
5. **Continuous Invalidation (Integrity Radar):** Ongoing drift detection that marks approvals `STALE` when underlying dependencies or policies change.
6. **Explainable Remediation (Remediation Planner):** Actionable, owner-attributed resolution paths instead of dead-end errors.
7. **Accountable Evidence (Evidence Ledger):** Hash-chained, exportable forensic records explaining every verdict, approval, invalidation, and execution.

## 3. Explicit Non-Goals

AEGIS is **NOT**:
- Another project management or roadmap planning tool.
- A generic AI chatbot or LLM wrapper.
- A universal network/API proxy over all of Atlassian Cloud (Forge does not provide one; see [06-platform-capabilities.md](./06-platform-capabilities.md)).
- A replacement for Atlassian Guard, Jira permissions, or Atlassian's native Rovo Studio admin controls — AEGIS **complements** them at the business-commitment and execution-safety layer.
- A certified regulatory compliance platform (SOC 2 / ISO / HIPAA certification is never claimed).

## 4. Target Personas

| Persona | Primary Pain Point | How AEGIS Serves Them |
| :--- | :--- | :--- |
| **Release Manager** | Releases get approved while security/QA tasks silently reopen across other projects. | Butterfly impact view, action-bound approvals, automatic stale-approval invalidation via Integrity Radar. |
| **Security & Compliance Lead** | Confluence policies drift from actual Jira execution; no proof *why* a release shipped. | Policy Studio linked to Confluence versions, separation-of-duties Approval Center, Evidence Ledger exports. |
| **Engineering Lead / Developer** | Blocked transitions with opaque error messages and unclear owners across teams. | Contextual Issue Panel showing exact failed policy predicates and ranked Remediation Planner steps. |
| **AI Platform / Governance Admin** | Rovo and MCP agents act inside valid user permissions but suffer drift or prompt injection. | Governed `rovo:mcp` / `rovo:agent` action tools, deterministic gateway blocking, attributable agent audit trail. |

## 5. Success Criteria

### Codegeist 2026 Competition Success
- Complete, genuine end-to-end execution of the 15-step MeridianPay fintech scenario on a live Jira Cloud site (zero mocked backend transitions).
- High-craft, Linear-grade Custom UI embedded cleanly in both `jira:globalPage` and `jira:issuePanel`.
- Native `rovo:agent` + `rovo:mcp` integration verified alongside deterministic rogue-agent blocking.
- Honest, crystal-clear coverage matrix distinguishing Preventive, Detective, Advisory, and Unsupported surfaces.

### Post-Hackathon Enterprise Readiness
- Zero external infrastructure dependencies ("Runs on Atlassian" friendly).
- Clean fresh-site onboarding and Marketplace commercialization path (see [31-production-readiness.md](./31-production-readiness.md)).
