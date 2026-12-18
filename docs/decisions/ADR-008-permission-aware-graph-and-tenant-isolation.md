# ADR-008: Permission-Aware Graph Retrieval, Tenant Isolation & Tamper-Evident Ledger

- **Status:** Accepted
- **Date:** 2026-12-18
- **Owners:** Dev 1

## Context

An organizational graph aggregates data across multiple Jira projects (Engineering, Security, QA, Release Management) and Confluence spaces. If an Engineering user or an agent acting on their behalf runs a Butterfly simulation that traverses into a restricted Security project, a naive graph engine would leak sensitive vulnerability titles, descriptions, or owner names through graph nodes or remediation explanations.

Additionally, enterprise governance requires strong tenant isolation and credible auditability without making false compliance claims.

## Decision

1. **Tenant Isolation:**
   - Rely on Forge's native per-installation storage isolation (separate SQL database & KVS namespace per site install).
   - Defense-in-depth: persist `cloudId` (derived solely from Forge invocation context, never client input) on every core table and assert `row.cloudId === ctx.cloudId` in repository reads.
2. **Permission-Aware Graph Retrieval & Redaction:**
   - Interactive UI resolvers and Rovo actions execute Jira/Confluence checks using `api.asUser()` by default.
   - Background sync (`triggers` / `scheduledTrigger`) operates via `api.asApp()` to keep the graph current, tagging every node with `sourceProjectKey` / `sourceSpaceId` / `securityLevelId`.
   - Before returning any graph subgraph, simulation impact path, or remediation plan to a user/agent, AEGIS verifies the caller's read access to referenced Jira issues/projects via `api.asUser()` (batched JQL visibility check `/rest/api/3/search/jql` for referenced keys + `/rest/api/3/mypermissions`).
   - Any node the caller cannot view is **redacted** into an opaque placeholder: `{ id: hashedRef, title: "Restricted Dependency", visibility: "RESTRICTED", status: "UNKNOWN" }`.
   - Policy evaluation treats restricted/unreadable required evidence as `UNKNOWN` (fail-closed) without revealing *why* or *what* the restricted issue says.
3. **Hash-Chained Evidence Ledger (Honest Terminology):**
   - Every governance event (request, simulation, evaluation, approval, invalidation, execution attempt, post-execution verification) appends an immutable row to `evidence_ledger`.
   - Each row computes `entry_hash = SHA-256(prev_entry_hash + '|' + canonicalJson(payload))`, forming a verifiable chain per installation with an on-demand `verifyLedgerIntegrity()` check.
   - Documentation and UI explicitly label this **"Hash-Chained Tamper-Evident Application Ledger"** — never claiming hardware WORM immutability or certified regulatory compliance.

## Alternatives Considered

- **Always querying with `asApp()` and hiding UI links:** Catastrophic broken-access-control / confused-deputy vulnerability. **Strictly rejected.**
- **Building zero background graph cache (live-only per request):** Too slow for multi-hop cross-project graphs and makes proactive Integrity Radar impossible. **Rejected; hybrid sync + caller-scoped redaction chosen.**

## Consequences

- **Positive:** Eliminates cross-project information leakage via graph traversal or Rovo explanations; satisfies Forge security review criteria.
- **Negative:** Adds 1 batched `asUser()` JQL visibility check per interactive graph/simulation request (~150–300ms), well within the 25s resolver timeout.
