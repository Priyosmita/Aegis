# AEGIS — Developer & Coding-Agent File Ownership

> Authoritative rule reference: `docs/26-development-workflow.md`.

## Ownership Matrix

| Directory / File Pattern | Primary Owner | Secondary Access | Coordination Protocol |
| :--- | :---: | :---: | :--- |
| `src/domain/**` | **Dev 1** | Read-only (Dev 2) | Pure deterministic TS; zero `@forge/*` imports. |
| `src/application/**` | **Dev 1** | Read-only (Dev 2) | Gateway, Radar, Approval, Ledger, Authz, Rovo tools. |
| `src/adapters/storage-sql/**` | **Dev 1** | Read-only (Dev 2) | Forge SQL migrations & repositories. |
| `src/adapters/storage-kvs/**` | **Dev 1** | Read-only (Dev 2) | KVS leases, idempotency, rate limits, event dedupe. |
| `src/adapters/triggers/**` | **Dev 1** | Read-only (Dev 2) | Jira/Confluence triggers & scheduled reconciliation. |
| `src/adapters/rovo/**` | **Dev 1** | Review (Dev 2) | Rovo `action` & `rovo:mcp` handlers. |
| `src/adapters/validator/**` | **Dev 1** | Read-only (Dev 2) | P1 `jira:workflowValidator` handler. |
| `src/adapters/jira/**` | **Dev 2** | Review (Dev 1) | Implements `JiraPort` (`asUser`/`asApp`). |
| `src/adapters/confluence/**` | **Dev 2** | Review (Dev 1) | Implements `ConfluencePort` (P1). |
| `src/adapters/teamwork-graph/**` | **Dev 2** | Review (Dev 1) | Optional P1 enrichment with direct REST fallback. |
| `src/adapters/resolvers/*.resolver.ts` | **Split by domain file** | Peer review | Never edit same resolver file concurrently. |
| `static/aegis-ui/**` | **Dev 2** | Review (Dev 1) | Vite + React + TS + Tailwind + `@xyflow/react`. |
| `scripts/demo-seed/**` | **Dev 2** | Review (Dev 1) | MeridianPay synthetic demo generator. |
| `src/shared/**` | **Joint** | Mandatory PR review | Contract-first; locked in T-002 before fan-out. |
| `manifest.yml`, `package.json`, `src/index.ts` | **Coordinated Lock** | 1 editor at a time | Announce before editing; run `npx @forge/cli lint`. |
| `docs/**`, `.agents/context/**` | **Joint** | Update on ADR/milestone | Keep single-source-of-truth discipline. |
