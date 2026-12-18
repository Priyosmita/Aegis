---
description: Authoritative engineering rules, security invariants, file ownership, and context-loading map for AEGIS (Atlassian Codegeist 2026).
---

# AEGIS — Engineering Rules & Agent Operating Manual

> **Product:** AEGIS — Organizational governance and execution safety layer for humans, automations, and autonomous AI agents on Atlassian Forge.
> **Philosophy:** *Understand the consequences before acting. Keep organizational commitments valid as conditions change.*
> **Registered Forge App ID:** `ari:cloud:ecosystem::app/8189a387-d72a-4b40-99ab-79e594cb5ac4` (**NEVER overwrite or run `forge create`**).

## 1. Mandatory Context Loading (Read Before Acting)

Do **not** rely on chat memory. Before editing code, read:
1. `.agents/context/status.md` — Current phase, completed tasks, active blockers, and open decisions.
2. `.agents/context/ownership.md` — Dev 1 / Dev 2 file ownership boundaries.
3. Only the authoritative spec(s) in `docs/` for your assigned task (see `docs/00-project-context.md` for the master index).

## 2. Non-Negotiable Architecture & Security Invariants

1. **Deterministic Final Authority:** LLMs (Rovo / MCP) explain, investigate, draft, and propose. AEGIS's pure deterministic TypeScript engines (`src/domain/`) ALWAYS compute the final `ALLOW` / `REVIEW` / `BLOCK` verdict. Never let generated text or LLM arguments bypass policies or approvals.
2. **Pure Domain Boundary:** `src/domain/**` and `src/shared/**` MUST remain 100% pure TypeScript with **zero** imports from `@forge/*` or network I/O.
3. **Three-Valued Fail-Closed Logic:** Policy evaluation uses Kleene 3-valued logic (`TRUE`, `FALSE`, `UNKNOWN`). Missing, stale, or restricted required evidence yields `UNKNOWN` and MUST NEVER silently become `ALLOW`.
4. **Action-Bound & Evidence-Bound Approvals:** Approvals bind to SHA-256 `actionFingerprint` + `evidenceFingerprint` + TTL + single-use `CONSUMED` transition + server-enforced Separation of Duties (`approverAccountId !== requesterAccountId`). Agents cannot approve actions or publish policies.
5. **Dual-Layer Invalidation:** Integrity Radar invalidates drifted approvals asynchronously via Forge triggers, AND Action Gateway synchronously fetches live Jira state and re-verifies `evidenceFingerprint` immediately before executing any transition.
6. **Trusted Server-Side Identity Only:** Derive `accountId` and `cloudId` strictly from Forge `req.context`. NEVER accept client-supplied identities, roles, or evidence assertions.
7. **Permission-Aware Graph Retrieval:** Use `api.asUser()` for all interactive reads/writes. Use `api.asApp()` strictly in background triggers/reconciliation, and ALWAYS filter/redact nodes via `asUser()` visibility checks before returning graph, simulation, remediation, or ledger data (`RESTRICTED_DEPENDENCY`).
8. **Honest Platform Boundaries:** Maintain the 4-tier coverage model (`PREVENTIVE`, `DETECTIVE`, `ADVISORY`, `UNSUPPORTED`). Never claim universal API interception, instantaneous trigger enforcement, hardware WORM immutability, or certified regulatory compliance.
9. **Zero Secrets:** Never write Atlassian tokens, OAuth secrets, or credentials into code, docs, tests, or logs. Never deploy, install, upgrade, or touch live site environments without explicit authorization.

## 3. Technology & Coding Conventions

- **Stack:** Forge-native (`nodejs26.x`, `arm64`), strict TypeScript (`noImplicitAny`, `strictNullChecks`), Zod runtime validation at every trust boundary, Forge SQL primary + Forge KVS leases/idempotency (`ADR-001`), Vite + React + TypeScript + Tailwind CSS + `@xyflow/react` + TanStack Query + Motion + Lucide (`ADR-003`).
- **Forge APIs:** Use Jira REST v3 `/rest/api/3/search/jql` (token pagination), `/transitions`, `/issueLinks`, `/mypermissions`; Confluence REST v2 `/wiki/api/v2/pages` (cursor pagination). Call `view.theme.enable()` at Custom UI startup.
- **No Hardcoding:** Never hardcode tenant `cloudId`, project keys, or Jira status labels inside `src/domain/**` (use `statusCategory` + policy config). Use synthetic data ONLY in tests and the explicitly labeled MeridianPay Demo Seeder.
- **Validation Gate:** Run `npm run typecheck`, `npm run test`, and `npx @forge/cli lint` (when `manifest.yml` changes) before finishing any implementation task. Update `.agents/context/status.md` after every milestone.

## 4. Multi-Agent File Ownership Summary

- **Dev 1 owns:** `src/domain/**`, `src/application/**`, `src/adapters/{storage-sql,storage-kvs,triggers,rovo,validator}/**`.
- **Dev 2 owns:** `src/adapters/{jira,confluence,teamwork-graph}/**`, `static/aegis-ui/**`, `scripts/demo-seed/**`.
- **Joint / Lock-Coordinated:** `src/shared/**` (PR-reviewed contract changes only), `manifest.yml`, `package.json`, `src/index.ts` (one editor at a time).
- Never modify files outside your assigned task's ownership boundary without explicit handoff.

## 5. Authoritative Documentation Map

- Master Index & Repo State: `docs/00-project-context.md`
- Platform Capabilities & Scopes: `docs/06-platform-capabilities.md`
- Architecture, Domain & Data: `docs/07-system-architecture.md`, `docs/08-domain-model.md`, `docs/09-data-architecture.md`
- Subsystem Specs: `docs/10-organizational-graph.md` through `docs/19-agent-governance.md`
- API Contracts & Security: `docs/20-api-contracts.md`, `docs/22-security-threat-model.md`
- Design & UX: `docs/23-design-system.md`, `docs/24-user-experience.md`
- Roadmap & Demo: `docs/28-demo-scenario.md`, `docs/29-implementation-roadmap.md`
- ADRs & Diagrams: `docs/decisions/README.md`, `docs/diagrams/`
