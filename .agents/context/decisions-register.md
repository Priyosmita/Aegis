# AEGIS — Architectural Decisions & Known Limitations Register

> Authoritative ADRs live in `docs/decisions/`. Authoritative limitations live in `docs/32-known-limitations.md`.

## Active ADRs
- **ADR-001 (Proposed):** Hybrid Persistence — Forge SQL (11 tables, no DB FKs, 128 MiB dev) + Forge KVS (leases, idempotency, event dedupe). Fallback: KVS + Custom Entities if SQL dev provisioning fails.
- **ADR-002 (Accepted):** Hexagonal Architecture — `src/domain/` 100% pure TS with zero `@forge/*` imports.
- **ADR-003 (Accepted):** Frontend Migration — Vite + React + TS + Tailwind CSS + `@xyflow/react` (`static/aegis-ui/`, `base: './'`, `view.theme.enable()`) replacing legacy CRA `static/hello-world/`.
- **ADR-004 (Accepted):** Four-Tier Governance Enforcement (`PREVENTIVE`, `DETECTIVE`, `ADVISORY`, `UNSUPPORTED`); P0 does not depend on Preview modules.
- **ADR-005 (Accepted):** Deterministic Kleene 3-Valued Policy DSL (Zod-validated JSON AST, zero arbitrary code eval, fail-closed `UNKNOWN`).
- **ADR-006 (Accepted):** Cryptographically Action-Bound & Evidence-Bound Approvals (`actionFingerprint` + `evidenceFingerprint` + SoD + TTL + synchronous execution-time live revalidation).
- **ADR-007 (Proposed):** Native `rovo:agent` + `rovo:mcp` exposing 8 Zod-validated tools + built-in Agent Simulation Harness fallback.
- **ADR-008 (Accepted):** Installation tenant isolation + `asUser()` permission-aware graph redaction (`RESTRICTED_DEPENDENCY`) + hash-chained tamper-evident application ledger.

## Critical Reminders (Never Violate)
- Never claim universal Jira API interception or instantaneous async trigger blocking.
- Never claim Varonis RovoBlast (patched July 8, 2026) remains exploitable.
- Never claim hardware WORM immutability or certified SOC 2 / ISO compliance.
- Never trust client-supplied `accountId`, `cloudId`, roles, or evidence flags.
