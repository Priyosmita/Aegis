# ADR-007: Native Rovo Guardian & MCP Tool Exposure (`rovo:agent` + `rovo:mcp`)

- **Status:** Proposed (Pending P1 Rovo/MCP entitlement verification on dev site)
- **Date:** 2026-12-18
- **Owners:** Dev 1 (action handlers & schemas), Dev 2 (agent prompt UX & agent visibility console)

## Context

Codegeist 2026 emphasizes context-aware AI apps and awards dedicated bonus prizes for **Best Rovo Agents** ($1,500) and **Best Atlassian MCP App** ($1,500). Meanwhile, AEGIS's flagship narrative centers on governing autonomous agents (including Rovo agents and external MCP-connected agents) so that untrusted LLM reasoning can never bypass deterministic organizational policy.

Verified Forge platform capabilities (Dec 2026):
- `rovo:agent` declares a native Rovo agent (`key`, `name`, `description`, `prompt`, `conversationStarters`, `actions`) whose actions execute with automatic user context inheritance (`principal.accountId`).
- `rovo:mcp` (max 1 per app, requires `app.rovo` metadata) exposes Forge `action` modules directly as MCP tools for Rovo Studio custom agents and authorized third-party MCP clients.
- Rovo action functions have a 55-second execution timeout (compared to 25s for UI resolvers).

## Decision

1. Implement a single set of **8 typed, Zod-validated Forge `action` modules** in `src/adapters/rovo/`, backed by the exact same `src/application/` services as the UI:
   - Read/Analyze (`GET`): `aegis_inspect_graph`, `aegis_simulate_action`, `aegis_evaluate_policy`, `aegis_plan_remediation`, `aegis_explain_decision`, `aegis_list_findings`
   - Governed Write (`CREATE` / `UPDATE`): `aegis_request_governed_action`, `aegis_execute_approved_action`
2. Expose these actions through **both**:
   - `rovo:agent` (`aegis-guardian`) — conversational governance co-pilot for Jira & Confluence users.
   - `rovo:mcp` (`aegis-mcp-server`) — governed execution gateway for Rovo Studio custom agents and external MCP clients.
3. **Strict Trust-Boundary Invariant:**
   - Rovo prompts and tool outputs are treated as untrusted advisory channels.
   - `aegis_request_governed_action` NEVER executes a sensitive Jira transition directly without a valid, independent human approval if policy returns `REVIEW` or `BLOCK`.
   - Every tool response returns structured, verifiable `decisionId`, `verdict`, `evidenceFingerprint`, and redacted evidence summaries so Rovo explains decisions accurately without fabricating status.
   - Tool handlers strip/sanitize any Jira/Confluence text returned to the LLM and wrap untrusted issue/page content in explicit data delimiters to mitigate indirect prompt injection.

## Alternatives Considered

- **Calling external OpenAI/Anthropic APIs from Forge:** Adds external egress, API costs, data residency issues, and fails "Runs on Atlassian" simplicity. **Rejected.**
- **Read-only Rovo agent without governed action tools:** Misses the flagship rogue-agent governance scenario and `rovo:mcp` bonus prize. **Rejected.**

## Consequences

- **Positive:** Single backend logic powers UI, Rovo Chat, Rovo Studio, and external MCP clients; directly qualifies for both Rovo and MCP bonus categories.
- **Contingency:** If the dev Jira site lacks Rovo licensing/entitlement during development, the exact same 8 tool endpoints remain testable via a built-in **Agent Simulation Harness** in AEGIS's `Agents` tab and `Action Gateway`, so the full flagship demo works regardless of site Rovo licensing!
