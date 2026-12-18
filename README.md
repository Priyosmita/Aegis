# AEGIS

**Organizational governance and execution safety layer for humans, automations, and autonomous AI agents on Atlassian Cloud.**

> *Understand the consequences before acting. Keep organizational commitments valid as conditions change.*

Built natively on **Atlassian Forge** for **Codegeist 2026** ([codegeist2026.devpost.com](https://codegeist2026.devpost.com/)).

---

## What AEGIS Does

Traditional permissions check *whether* a user or AI agent can modify a Jira issue. **AEGIS** deterministically checks *whether that action still satisfies organizational commitments* across cross-project dependencies, live verified evidence, versioned policies, and independent human approvals:

- **Organizational Graph:** Typed, provenance-tracked cross-project dependency graph with reverse indexes, cycle detection, and permission-aware redaction.
- **Butterfly Simulation Engine:** Zero-mutation counterfactual blast-radius analysis showing direct/indirect cross-project effects before execution.
- **3-Valued Policy Engine & Policy Studio:** Deterministic Kleene 3-valued (`TRUE` / `FALSE` / `UNKNOWN`) versioned policy ASTs — missing or restricted evidence fails safely, never silently allowing execution.
- **Action Gateway:** 12-stage governed execution boundary with idempotency, execution leases, cryptographic `actionFingerprint` + `evidenceFingerprint` matching, and synchronous live Jira revalidation.
- **Approval Center:** Independent, state-bound approvals with server-enforced Separation of Duties, expiration, revocation, and stale detection.
- **Integrity Radar:** Continuous drift monitoring via Jira/Confluence Forge triggers and scheduled reconciliation that invalidates stale approvals when dependencies reopen or policies change.
- **Remediation Planner:** Bounded deterministic search generating ranked, owner-attributed steps to unblock rejected operations legitimately.
- **Evidence Ledger:** Hash-chained, tamper-evident decision records with chain integrity verification and JSON/CSV audit export.
- **Rovo Guardian & MCP (`rovo:agent` + `rovo:mcp`):** Conversational explanation and governed agent tool execution where the deterministic engine — never the LLM — holds final authority.

---

## Current Project Phase

**Phase:** Initialization & Architecture Complete (Awaiting Approval to Begin P0 Implementation).
- Registered Forge App ID (preserved): `ari:cloud:ecosystem::app/8189a387-d72a-4b40-99ab-79e594cb5ac4`
- Runtime: `nodejs26.x`, `arm64`

---

## Documentation Navigation

Start at **[docs/00-project-context.md](./docs/00-project-context.md)** for the complete 35-document engineering index, or jump directly to:

- **Product & Research:** [Vision](./docs/01-product-vision.md) · [Problem & Rovo Security Research](./docs/02-problem-research.md) · [PRD](./docs/03-product-requirements.md) · [Competitors](./docs/04-competitive-analysis.md)
- **Atlassian Platform:** [Ecosystem Guide](./docs/05-atlassian-ecosystem.md) · [Capability Matrix & Scopes](./docs/06-platform-capabilities.md) · [Known Limitations](./docs/32-known-limitations.md)
- **Architecture & Contracts:** [System Architecture](./docs/07-system-architecture.md) · [Domain Model](./docs/08-domain-model.md) · [Data Architecture](./docs/09-data-architecture.md) · [API Contracts](./docs/20-api-contracts.md) · [ADRs](./docs/decisions/README.md) · [Diagrams](./docs/diagrams/system-architecture.md)
- **Security & UX:** [Threat Model](./docs/22-security-threat-model.md) · [Design System](./docs/23-design-system.md) · [UX & IA](./docs/24-user-experience.md)
- **Execution & Demo:** [MeridianPay 15-Step Demo](./docs/28-demo-scenario.md) · [Implementation Roadmap](./docs/29-implementation-roadmap.md) · [Dev Workflow](./docs/26-development-workflow.md) · [Deployment Guide](./docs/27-deployment-guide.md) · [Codegeist Strategy](./docs/30-hackathon-strategy.md)

## Agent Context

AI coding agents (Antigravity, Kiro, Codex, Gemini) MUST read **[AGENTS.md](./AGENTS.md)** and **[.agents/context/status.md](./.agents/context/status.md)** before starting work.
