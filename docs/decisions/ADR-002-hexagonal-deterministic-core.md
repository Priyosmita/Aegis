# ADR-002: Hexagonal Architecture with Pure Deterministic Core Engines

- **Status:** Accepted
- **Date:** 2026-12-18
- **Owners:** Dev 1

## Context

AEGIS's core value proposition is **deterministic governance** — Butterfly simulations, Kleene 3-valued policy evaluation, cryptographic fingerprinting, and remediation search must produce identical, auditable outputs given identical inputs, regardless of whether they are triggered from a Jira Global Page, Issue Panel, Rovo Agent, MCP tool, Forge product trigger, or Vitest suite.

Moreover, Dev 1 and Dev 2 must build in parallel across a tight 4-day Codegeist 2026 window without blocking on live Jira Cloud latency or Forge deployment cycles.

## Decision

Structure the backend under a strict **Hexagonal (Ports & Adapters)** layout:
- `src/shared/` — Canonical TypeScript domain types, Zod validation schemas, error codes, and deterministic test fixtures shared by backend and Custom UI.
- `src/domain/` — **100% pure TypeScript engines** with **zero imports** from `@forge/*` or network APIs:
  - `graph/` (in-memory graph operations, BFS/DFS bounded traversals, cycle detection, reverse-index queries)
  - `butterfly/` (immutable state overlay, counterfactual propagation, scenario diffing)
  - `policy/` (3-valued Kleene evaluator, AST validator, conflict detector)
  - `remediation/` (bounded prerequisite discovery and ranked path planner)
  - `crypto/` (RFC 8785-style canonical JSON serialization, SHA-256 fingerprints, ledger hash-chain verifier)
  - `ports/` (TypeScript interfaces for repositories, Atlassian clients, clock, logger)
- `src/application/` — Orchestration services wiring domain engines to ports:
  - `action-gateway/`, `integrity-radar/`, `approval-service/`, `ledger-service/`, `sync-service/`, `rovo-tools/`
- `src/adapters/` — Thin Forge-specific infrastructure implementations:
  - `jira/`, `confluence/`, `teamwork-graph/`, `storage-sql/`, `storage-kvs/`, `resolvers/`, `triggers/`, `rovo/`

## Alternatives Considered

- **Resolver-centric monolithic scripts:** Fast for hello-world apps, impossible to unit test cleanly, mixes Forge API calls with policy logic, causes merge conflicts between Dev 1 and Dev 2. **Rejected.**
- **Microservices / Forge Remote:** Unnecessary network hops, external hosting overhead, breaks Forge-native simplicity. **Rejected.**

## Consequences

- **Positive:** Domain engines execute in <5ms in Vitest with property-based tests and deterministic fixtures; Dev 2 can build the entire UI against typed contracts and fixtures before live Jira ingestion finishes; zero vendor lock-in inside core governance logic.
- **Negative:** Slightly more initial directory scaffolding and explicit DTO mapping at adapter boundaries.
- **Enforcement:** ESLint boundary rule forbids `@forge/*` imports inside `src/domain/**` and `src/shared/**`.
