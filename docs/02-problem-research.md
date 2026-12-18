# 02 — Problem Research & Threat Landscape

## 1. The Structural Gap in Enterprise Execution Governance

Modern software and regulated enterprises coordinate consequential commitments across fragmented Atlassian surfaces:
- **Jira Software / JSM** stores work items, epics, cross-project issue links, incidents, and release tickets.
- **Confluence** stores release policies, security review standards, CAB procedures, and architecture decisions.
- **Rovo Agents, Atlassian Automation, and MCP-connected AI agents** increasingly inspect and mutate these systems autonomously.

Seven systemic failure modes recur across organizations:

1. **Premature Action Under Unresolved Dependencies:** A release issue is transitioned to *Approved* or *Ready for Production* while a blocking Security or QA issue in another project remains open or unverified.
2. **Stale Authorization (Silent Post-Approval Drift):** A release passes review at 10:00 AM. At 10:45 AM, a linked security vulnerability reopens (`SEC-42`). Jira retains the stale "Approved" status or static approval flag, allowing deployment of unsafe code.
3. **Policy-Execution Divergence:** A Confluence release policy is updated to require penetration testing for payment-tier services, yet existing Jira workflows continue enforcing outdated checklists.
4. **Opaque Authorization Forensics:** Weeks after an incident, auditors ask *who* authorized a change, *what* dependency state existed at decision time, and *which* policy version governed it. Jira's flat issue history cannot reconstruct cross-project state snapshots.
5. **Cross-Team Blind Spots:** Teams modify deadlines, scope, or issue status locally without seeing downstream cross-project blast radius.
6. **Silent Failure on Missing Evidence:** Naive automation rules check `if (blockers.length === 0)` — treating unreadable, missing, or unsynced data as "safe to proceed."
7. **Autonomous Agent Misbehavior Within Valid Permissions:** An AI agent with legitimate `write:jira-work` permissions (inherited from the invoking user) closes unresolved incidents, approves releases, or cascades transitions due to objective drift, hallucinated prerequisites, or indirect prompt injection.

## 2. Documented Rovo & Agentic Security Research (Verified Dec 2026)

Two landmark disclosures in **August 2026** demonstrated why permission inheritance alone is insufficient for autonomous AI agents in Atlassian ecosystems:

### A. Varonis Threat Labs — "RovoBlast" (Disclosed Aug 2026; Patched by Atlassian July 8, 2026)
- **Mechanism:** A parameter-to-prompt vulnerability via the `rovoChatPrompt` URL parameter allowed an attacker-crafted link to pre-fill and trigger Rovo Chat instructions under an authenticated user's valid permissions.
- **Blast Radius:** Using Rovo's *ResearchAgent* and connected SaaS integrations (Jira, Confluence, Slack, M365, Google Workspace), a single click could instruct the agent to harvest authorized corporate data and exfiltrate it via rendered URLs.
- **Status & Integrity Note:** Reported via Bugcrowd in late 2025 and **patched by Atlassian on July 8, 2026** prior to DEF CON 34. AEGIS **never** claims RovoBlast remains exploitable. Instead, RovoBlast proves a permanent architectural truth: *when an AI agent acts with full user permissions, any control-flow hijack turns valid technical permissions into organizational damage.*

### B. PromptArmor — Zero-Click Indirect Prompt Injection Against Rovo (Disclosed Aug 2026)
- **Mechanism:** Demonstrated content-borne indirect prompt injection where malicious instructions hidden inside untrusted documents, uploaded files, or Confluence pages were interpreted by the AI assistant as authoritative commands during routine reading/summarization.
- **Architectural Lesson:** Untrusted data inside Jira descriptions, comments, and Confluence pages sits in the **same token stream** as instructions. Therefore, **an LLM reading Jira/Confluence content must NEVER be the final authorization authority for state-changing operations.**

## 3. How AEGIS Complements Atlassian's Native Security Controls

Atlassian already ships strong foundational controls (verified Dec 2026):
- **Permission Inheritance:** Rovo respects user-level Jira/Confluence read/write permissions.
- **Atlassian Guard (Standard & Premium):** Sensitive data discovery/classification, connector allowlists/blocklists for Teamwork Graph ingestion, and enhanced audit logs for Rovo/MCP activity.
- **Rovo Studio Governance:** Admin restrictions on agent creation, visibility, Editor/Manager roles, and opt-in admin controls for external MCP and Agent-to-Agent (A2A) connections.

**Where Atlassian Guard stops and AEGIS begins:**
- Atlassian Guard governs **data access, identity, and connector posture** (*who can see what, which agents/connectors are enabled*).
- AEGIS governs **contextual business-commitment integrity at execution time** (*does this specific proposed mutation satisfy cross-project dependencies, live verified evidence, versioned policies, and non-stale independent human approvals?*).

## 4. Implications for AEGIS Architecture

1. **Deterministic Final Authority:** Every `ALLOW` / `REVIEW` / `BLOCK` verdict is computed by pure deterministic TypeScript engines (`Butterfly` + `3-Valued Policy Engine`), never by an LLM.
2. **Untrusted Content Isolation:** Jira comments, descriptions, and Confluence bodies are parsed as structured data — never executable policy or approval overrides.
3. **Cryptographic State Binding:** Approvals bind to exact `actionFingerprint` + `evidenceFingerprint` hashes and are revalidated live at execution time.
4. **Fail-Closed Three-Valued Logic:** Missing, stale, or permission-restricted evidence evaluates to `UNKNOWN`, blocking high-risk execution rather than silently passing.
