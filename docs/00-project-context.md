# 00 — Project Context & Master Documentation Index

> **Authoritative Role:** Master index, repository snapshot, and single-source-of-truth registry for **AEGIS**.

## 1. Project Identity

| Attribute | Value |
| :--- | :--- |
| **Product Name** | **AEGIS** |
| **Positioning** | Organizational governance and execution safety layer for humans, automations, and autonomous AI agents |
| **Philosophy** | *Understand the consequences before acting. Keep organizational commitments valid as conditions change.* |
| **Competition** | Atlassian Codegeist 2026 ([codegeist2026.devpost.com](https://codegeist2026.devpost.com/)) |
| **Verified Deadline** | **December 22, 2026, 12:00 PM PST** (December 23, 2026, 01:30 AM IST) |
| **Team** | Dev 1 (Core Intelligence, Security, Gateway, Rovo/MCP) & Dev 2 (UX, Custom UI, Adapters, Demo Ops) |
| **Platform** | Atlassian Forge-native (`nodejs26.x`, `arm64`, TypeScript-first) |

## 2. Current Repository & Environment State (Verified 2026-12-18)

| Item | Observed State | Notes |
| :--- | :--- | :--- |
| **Workspace Path** | `/Users/rijuraj/Abyss/hackathon/aegis` | Outer folder; Git repo & Forge app root is `aegis/` |
| **Forge App Root** | `/Users/rijuraj/Abyss/hackathon/aegis/aegis` | Contains `manifest.yml`, `package.json`, `src/`, `static/` |
| **Registered Forge App ID** | `ari:cloud:ecosystem::app/8189a387-d72a-4b40-99ab-79e594cb5ac4` | **MUST BE PRESERVED** — never re-run `forge create` |
| **Git State** | Branch `master`, **0 commits**, **0 remotes configured** | Needs initial commit and shared remote repo setup |
| **Current Modules** | `jira:issuePanel` (`aegis-hello-world-panel`), `function` (`resolver`) | Template scaffold (`src/index.js` fetches issue labels) |
| **Current Scopes** | `read:jira-work` | Needs least-privilege expansion per [06-platform-capabilities.md](./06-platform-capabilities.md) |
| **Current Runtime** | `nodejs26.x`, `memoryMB: 256`, `architecture: arm64` | Recommend raising to `512` MB for graph/simulation |
| **Current Frontend** | `static/hello-world/` (React 16 + `react-scripts@5.0.1`, `.npmrc` added) | Planned migration to Vite + React + TS + Tailwind ([ADR-003](./decisions/ADR-003-custom-ui-vite-react-ts-migration.md)) |
| **Local Toolchain** | Node `v24.15.0`, npm `11.12.1`; `forge` CLI not in default shell PATH | Verify `npx @forge/cli` or install `@forge/cli` globally before deploy |
| **Installed Agent Skills** | `forge-app-builder`, `forge-debugger`, `forge-security-review`, `forge-app-review`, `forge-cost-optimizer`, `forge-connector`, `forge-onboarding` | Located at `~/.agents/skills/` |
| **MCP Servers** | No Forge MCP server active in current session | Official web docs + local skill references used |
| **Deployment Status** | Reported 1 dev installation, 2 contributors registered on Forge Developer Console | Do not redeploy or modify live site during planning |

## 3. Single-Source-of-Truth Documentation Index

Each topic has **one authoritative document**. Other documents cross-link rather than duplicate.

### Strategy, Problem & Ecosystem
- [01-product-vision.md](./01-product-vision.md) — Vision, core thesis, non-goals, target personas, success metrics
- [02-problem-research.md](./02-problem-research.md) — Enterprise failure modes, RovoBlast & PromptArmor security analysis
- [03-product-requirements.md](./03-product-requirements.md) — Functional & non-functional requirements across P0 / P1 / P2
- [04-competitive-analysis.md](./04-competitive-analysis.md) — Verified competitor matrix & differentiation
- [05-atlassian-ecosystem.md](./05-atlassian-ecosystem.md) — Deep guide to Jira, Confluence, Rovo, Forge, Guard, Teamwork Graph
- [06-platform-capabilities.md](./06-platform-capabilities.md) — Verified / Preview / Unsupported platform capability matrix & scopes

### Architecture & Core Data
- [07-system-architecture.md](./07-system-architecture.md) — Hexagonal architecture, module layout, runtime topology
- [08-domain-model.md](./08-domain-model.md) — Canonical entities, enums, invariants, provenance model
- [09-data-architecture.md](./09-data-architecture.md) — Forge SQL schema, KVS key layout, quotas, retention

### Subsystem Specifications
- [10-organizational-graph.md](./10-organizational-graph.md) — Typed graph, provenance, reverse indexes, permission-aware retrieval
- [11-butterfly-engine.md](./11-butterfly-engine.md) — Counterfactual simulation engine, overlays, propagation, scenario diff
- [12-policy-engine.md](./12-policy-engine.md) — Three-valued Kleene DSL, AST schema, conflict detection, Policy Studio
- [13-action-gateway.md](./13-action-gateway.md) — Controlled execution lifecycle, leases, idempotency, live revalidation
- [14-integrity-radar.md](./14-integrity-radar.md) — Continuous drift detection, approval invalidation, reconciliation
- [15-remediation-planner.md](./15-remediation-planner.md) — Bounded deterministic prerequisite search and path ranking
- [16-approval-system.md](./16-approval-system.md) — Action/evidence-bound approvals, SoD, multi-stage & exceptions
- [17-evidence-ledger.md](./17-evidence-ledger.md) — Hash-chained tamper-evident decision ledger & audit export
- [18-rovo-mcp-integration.md](./18-rovo-mcp-integration.md) — `rovo:agent`, `action`, and `rovo:mcp` specifications
- [19-agent-governance.md](./19-agent-governance.md) — Rogue-agent threat model, execution controls, visibility

### Interfaces, Events & Security
- [20-api-contracts.md](./20-api-contracts.md) — Shared Zod schemas, Forge resolver & Rovo tool contracts
- [21-event-architecture.md](./21-event-architecture.md) — Forge triggers, at-least-once deduplication, scheduled reconciliation
- [22-security-threat-model.md](./22-security-threat-model.md) — 21-threat matrix, invariants, residual risks

### Experience, Quality & Execution
- [23-design-system.md](./23-design-system.md) — Linear-inspired monochromatic tokens, typography, component standards
- [24-user-experience.md](./24-user-experience.md) — 11-view Global Page IA, Issue Panel UX, interaction flows
- [25-testing-strategy.md](./25-testing-strategy.md) — Vitest, property tests, contract tests, adversarial & smoke tests
- [26-development-workflow.md](./26-development-workflow.md) — Dev 1/Dev 2 git/worktree workflow & multi-agent file ownership
- [27-deployment-guide.md](./27-deployment-guide.md) — Per-dev environments, lint, deploy, install, upgrade runbook
- [28-demo-scenario.md](./28-demo-scenario.md) — MeridianPay Fintech 15-step end-to-end flagship demonstration
- [29-implementation-roadmap.md](./29-implementation-roadmap.md) — Dependency-aware task graph & 4-day Codegeist critical path
- [30-hackathon-strategy.md](./30-hackathon-strategy.md) — Codegeist 2026 category, bonus prizes, judging & video plan
- [31-production-readiness.md](./31-production-readiness.md) — Observability, quotas, cost discipline, privacy & Marketplace path
- [32-known-limitations.md](./32-known-limitations.md) — Explicit platform constraints and honest scope boundaries
- [33-technical-debt.md](./33-technical-debt.md) — Accepted hackathon trade-offs and post-Codegeist remediation plan
- [34-source-references.md](./34-source-references.md) — Verified official documentation URLs and verification dates

### Architecture Decisions & Diagrams
- [decisions/README.md](./decisions/README.md) — ADRs (`ADR-001` through `ADR-008`)
- [diagrams/](./diagrams/system-architecture.md) — System, sequence, state machine, radar, security, and ownership diagrams
