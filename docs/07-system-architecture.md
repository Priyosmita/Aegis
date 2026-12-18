# 07 — System Architecture

> **Visual Reference:** See [diagrams/system-architecture.md](./diagrams/system-architecture.md) and [ADR-002](./decisions/ADR-002-hexagonal-deterministic-core.md).

## 1. Architectural Style

AEGIS follows a **Hexagonal (Ports & Adapters) Serverless Monolith** tailored specifically for Atlassian Forge (`nodejs26.x`, `arm64`, `512MB`).

- **Why a Modular Monolith inside One Forge App:** Zero inter-service network latency, single atomic deployment via `forge deploy`, native per-installation storage isolation, zero external infrastructure, and clear compile-time module boundaries between Dev 1 and Dev 2.
- **Strict Dependency Rule:**
  `adapters/` → `application/` → `domain/` → `shared/`
  `domain/` and `shared/` MUST NEVER import `@forge/api`, `@forge/sql`, `@forge/kvs`, `@forge/bridge`, or perform I/O.

## 2. Target Repository Layout (Post-Initialization)

```text
aegis/
├── AGENTS.md                        # Concise engineering rules for all AI coding agents
├── README.md                        # Project overview & quickstart
├── manifest.yml                     # Forge app manifest (App ID preserved!)
├── package.json                     # Backend & tooling workspace dependencies
├── tsconfig.json                    # Strict TypeScript config
├── vitest.config.ts                 # Unit, integration, contract & property test runner
├── .agents/context/                 # Persistent project state, blockers & ownership
├── docs/                            # Master engineering specification (00-34, decisions/, diagrams/)
├── src/
│   ├── index.ts                     # Forge manifest function entrypoint exports
│   ├── shared/                      # Shared contracts (imported by backend & frontend)
│   │   ├── types/                   # Canonical domain types & enums
│   │   ├── schemas/                 # Zod runtime validation schemas
│   │   ├── errors/                  # Typed AegisError codes & serialization
│   │   └── fixtures/                # Deterministic MeridianPay fintech fixtures
│   ├── domain/                      # PURE deterministic engines (zero @forge/* imports)
│   │   ├── ports/                   # Repository, Jira, Confluence, Clock, Logger interfaces
│   │   ├── crypto/                  # Canonical JSON, SHA-256 fingerprints, hash chain
│   │   ├── graph/                   # Typed graph ops, BFS/DFS, cycles, reverse index
│   │   ├── butterfly/               # Immutable counterfactual state & propagation
│   │   ├── policy/                  # 3-valued Kleene evaluator, AST validator, conflict detector
│   │   └── remediation/             # Bounded prerequisite search & path ranking
│   ├── application/                 # Use-case orchestrators
│   │   ├── authz/                   # Context derivation, role checks, node redaction
│   │   ├── sync-service/            # Full & incremental Jira/Confluence graph ingestion
│   │   ├── action-gateway/          # End-to-end governed execution pipeline
│   │   ├── approval-service/        # Action/evidence-bound approvals, SoD, revocation
│   │   ├── integrity-radar/         # Drift detection, approval invalidation, findings
│   │   ├── ledger-service/          # Append-only hash-chained writes, query & export
│   │   └── rovo-tools/              # 8 typed governance tool use-cases
│   └── adapters/                    # Forge-specific infrastructure implementations
│       ├── jira/                    # Jira REST API v3 client (asUser / asApp)
│       ├── confluence/              # Confluence REST API v2 client (P1)
│       ├── teamwork-graph/          # Optional Teamwork Graph enrichment (P1)
│       ├── storage-sql/             # Forge SQL migrations & repository implementations
│       ├── storage-kvs/             # Forge KVS leases, idempotency & sync cursors
│       ├── resolvers/               # @forge/resolver handlers for Custom UI
│       ├── triggers/                # Product event & scheduledTrigger handlers
│       ├── rovo/                    # Rovo action & rovo:mcp entrypoints (P1)
│       └── validator/               # Optional jira:workflowValidator handler (P1)
├── static/
│   └── aegis-ui/                    # Vite + React + TS + Tailwind Custom UI (replaces hello-world)
│       ├── src/
│       │   ├── main.tsx             # Calls view.theme.enable() & routes by moduleKey
│       │   ├── api/                 # Typed @forge/bridge invoke() wrappers + TanStack Query
│       │   ├── components/          # Linear-grade monochromatic design system primitives
│       │   ├── layouts/             # GlobalAppShell (collapsible sidebar) & IssuePanelShell
│       │   ├── pages/               # 11 Global Page views + Issue Panel view
│       │   └── hooks/               # Theme, context, keyboard shortcuts
│       └── vite.config.ts           # base: './' for Forge Custom UI CDN paths
└── tests/
    ├── unit/                        # Pure domain engine tests (Vitest)
    ├── property/                    # Fast-check property-based tests (graph/policy/crypto)
    ├── contract/                    # Resolver, Rovo tool, and adapter contract tests
    ├── integration/                 # End-to-end 15-step flagship scenario with fake Jira
    └── security/                    # Prompt injection, SoD bypass, redaction & TOCTOU tests
```

## 3. Forge Runtime & Module Topology

| Manifest Module | Key | Handler / Resource | Timeout | Execution Context |
| :--- | :--- | :--- | :---: | :--- |
| `jira:globalPage` | `aegis-global-page` | resource `main` (`static/aegis-ui/dist`) + resolver `ui-resolver` | 25s | `asUser()` default |
| `jira:issuePanel` | `aegis-hello-world-panel` *(preserved key or updated cleanly)* | resource `main` + resolver `ui-resolver` | 25s | `asUser()` default |
| `trigger` (Jira events) | `aegis-jira-trigger` | `index.handleJiraEvent` | 55s | `asApp()` background |
| `trigger` (Confluence P1) | `aegis-confluence-trigger` | `index.handleConfluenceEvent` | 55s | `asApp()` background |
| `scheduledTrigger` | `aegis-reconcile-trigger` | `index.handleScheduledReconcile` | 300s | `asApp()` background |
| `consumer` (Async Queue) | `aegis-sync-consumer` | `index.handleSyncQueue` | 300s | `asApp()` background |
| `rovo:agent` (P1) | `aegis-guardian` | actions `aegis_*` | 55s | `asUser()` inherited |
| `rovo:mcp` (P1) | `aegis-mcp-server` | tools `aegis_*` | 55s | `asUser()` inherited |
| `jira:workflowValidator` (P1) | `aegis-approval-validator` | `index.validateTransition` | 25s | Forge validator ctx |

## 4. Request Execution & Latency Budget

For interactive UI resolvers (hard cap **25s**):
- Context + Zod input validation: `< 5ms`
- Forge SQL graph + policy + approval read: `40–150ms`
- Live Jira freshness fetch (`asUser()`, batched): `200–600ms`
- Pure domain compute (Butterfly + Policy + Remediation + Fingerprints): `< 30ms`
- Forge SQL write + Ledger append: `50–150ms`
- **Total P95 Target:** `< 1.5s` (16x safety margin under Forge's 25s limit).
