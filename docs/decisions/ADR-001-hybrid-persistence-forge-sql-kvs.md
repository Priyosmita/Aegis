# ADR-001: Hybrid Persistence — Forge SQL (Primary) + Forge KVS (Coordination & Cache)

- **Status:** Proposed (Pending Step-1 Forge SQL smoke check on dev site)
- **Date:** 2026-12-18
- **Owners:** Dev 1 (schema & repositories), Dev 2 (query patterns)

## Context

AEGIS persists interconnected domain records per Atlassian site installation:
1. **Organizational Graph:** typed nodes, directed edges, provenance, and reverse-dependency indexes.
2. **Policies:** versioned AST rules, scopes, Confluence links, draft/published lifecycle.
3. **Action Requests & Approvals:** multi-stage, action-bound approvals requiring atomic state transitions and lookup by target issue or fingerprint.
4. **Integrity Radar Findings:** deduplicated drift records keyed by `(policyId, targetNodeId, approvalId)`.
5. **Evidence Ledger:** append-only hash-chained audit records queried by time range, actor, verdict, and target resource, plus full JSON/CSV export.

Atlassian Forge provides three hosted storage options (all natively isolated per app installation and Forge-hosted without external infrastructure):
- **Forge KVS (`@forge/kvs`):** 240 KiB max value size, 500-char key limit, 1,000 RPS, 4,000 reads/writes per min (10 KB rounding), transactions up to 25 ops. No ad-hoc multi-column filtering or joins.
- **Forge Custom Entities:** Built atop KVS; max 50 attributes and 7 custom indexes per entity, still bound by 240 KiB record size and limited query operators.
- **Forge SQL (`@forge/sql`):** Managed multi-tenant TiDB/MySQL-compatible relational database per installation. Limits (verified Dec 2026): 128 MiB dev / 256 MiB staging / 1 GiB prod, max 200 tables, 150 DML RPS, 25 DDL RPM, 16 MiB memory/query, 62.5s/min cumulative query time, SELECT 5s / DML 10s / DDL 20s timeout, JOINs supported, **no foreign-key constraints or cascading deletes**, single query per statement, unsupported in Atlassian Government Cloud (AGC).

## Decision

Adopt a **hybrid persistence model** behind strict TypeScript Repository interfaces:
1. **Forge SQL** is the primary relational store for graph nodes, graph edges (with explicit reverse-edge index `(target_id, edge_type)`), policies & versions, action requests, approvals, integrity findings, and the hash-chained evidence ledger.
2. **Forge KVS** is used strictly for high-frequency, small coordination primitives:
   - Idempotency keys (`idem:<key>`)
   - Short-TTL execution locks / optimistic concurrency leases (`lock:action:<targetId>`)
   - Incremental sync cursors and watermarks (`sync:cursor:<projectKey>`)
   - Tenant settings cache (`cfg:tenant`)
3. Application repositories enforce referential integrity in TypeScript because Forge SQL does not support database-level `FOREIGN KEY` constraints.
4. Migrations run via Forge's declarative SQL migration runner on app install/upgrade, keeping schema minimal (11 core tables, well below the 200-table cap).

## Alternatives Considered

| Alternative | Pros | Cons | Verdict |
| :--- | :--- | :--- | :--- |
| **KVS + Custom Entities only** | Zero SQL migration setup; higher raw RPS (1,000 vs 150); AGC compatible. | Complex reverse-dependency queries, ledger filtering/pagination, and join-heavy impact views require error-prone manual secondary indexes and multiple round-trips; 7-index ceiling per entity. | **Fallback contingency** if Forge SQL provisioning fails on target dev site. |
| **External DB (Supabase/Postgres)** | Full Postgres features, unlimited queries. | Violates Runs-on-Atlassian / Forge-native goal, introduces egress, credentials, data residency complexity, and hurts Codegeist judging. | **Rejected.** |

## Consequences

- **Positive:** Clean relational queries for reverse dependency lookup, ledger search, approval queues, and coverage reporting; stays 100% Forge-native ("Runs on Atlassian" friendly).
- **Negative / Risks:** Must respect 5s SELECT timeout, 16 MiB query memory, and 128 MiB dev quota; no DB-level foreign keys; not available on AGC.
- **Mitigation:** All storage access flows through `src/domain/ports/repositories.ts`. A KVS fallback repository can be swapped in during P0 Day 1 if `forge sql` encounters any platform provisioning block.
