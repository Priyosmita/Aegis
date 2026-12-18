# 26 — Two-Developer & Multi-Agent Development Workflow

> **Visual Reference:** See [diagrams/developer-ownership.md](./diagrams/developer-ownership.md).

## 1. Repository, Branching & Forge Environment Strategy

- **One Shared Git Repository:** Initialize Git remote (GitHub) from `/Users/rijuraj/Abyss/hackathon/aegis/aegis/` on `main` (rename/align initial branch cleanly on first commit).
- **One Registered Forge App ID:** `ari:cloud:ecosystem::app/8189a387-d72a-4b40-99ab-79e594cb5ac4` — NEVER run `forge create`.
- **Isolated Forge Development Environments:**
  - Dev 1 deploys to custom Forge environment `dev-1` (`forge environments create dev-1` or dedicated dev site install).
  - Dev 2 deploys to custom Forge environment `dev-2`.
  - Shared integration/demo environment: `development` (or `staging`) owned exclusively by **Designated Release Owner: Dev 1** (or agreed single owner) to prevent conflicting deploys!
- **Branching & Git Worktrees:**
  - Short-lived feature branches: `dev1/<task-id>-<slug>` and `dev2/<task-id>-<slug>`.
  - Merge into `main` frequently (every 3–6 hours during the 4-day sprint) via fast PR review.

## 2. Strict File Ownership Boundaries (Zero Merge-Conflict Design)

Because both developers use multiple AI coding agents (**Antigravity, Kiro, Codex, Gemini**), **simultaneous uncontrolled edits to the same files are strictly prohibited**.

| Path / Module | Exclusive Owner | Coordination Rule |
| :--- | :---: | :--- |
| `src/domain/**` | **Dev 1** | Pure engines; Dev 2 reads types only. |
| `src/application/**` | **Dev 1** | Orchestration, Gateway, Radar, Approvals, Ledger, Rovo tools. |
| `src/adapters/storage-sql/**`, `storage-kvs/**`, `triggers/**`, `rovo/**`, `validator/**` | **Dev 1** | Backend Forge storage, events, Rovo/MCP, workflow validator. |
| `src/adapters/jira/**`, `confluence/**`, `teamwork-graph/**` | **Dev 2** | Implements `JiraPort` / `ConfluencePort` defined by Dev 1 in `src/domain/ports/`. |
| `src/adapters/resolvers/**` | **Dev 2** (UI wiring) + **Dev 1** (core resolvers) | Split by file per domain (`graph.resolver.ts`, `gateway.resolver.ts`, `overview.resolver.ts`) so two developers never edit the same resolver file simultaneously! |
| `static/aegis-ui/**` | **Dev 2** | Full Vite + React + TS + Tailwind frontend & Issue Panel. |
| `scripts/demo-seed/**` | **Dev 2** | MeridianPay synthetic Jira/Confluence demo generator. |
| `src/shared/**` | **Joint (Contract-First)** | Locked in Milestone 0 (Day 1 Hours 0–4); any subsequent contract change requires explicit PR review from the other developer. |
| `manifest.yml`, `package.json`, `src/index.ts` | **Coordinated Lock** | Only one developer edits `manifest.yml` at a time via small dedicated PRs announced in team chat. |

## 3. Rules for AI Coding Agents (Antigravity, Kiro, Codex, Gemini)

1. **Read First:** Every agent session MUST read root [AGENTS.md](../AGENTS.md) and `.agents/context/status.md` before proposing or making edits.
2. **Respect Ownership:** An agent assigned to a Dev 2 UI task MUST NOT modify `src/domain/**` or `manifest.yml` without explicit handoff.
3. **Never Bypass Contracts:** Never cast resolver responses to `any` or invent undocumented fields — update `src/shared/schemas/` via a contract PR first.
4. **Update Context on Milestone Completion:** Update `.agents/context/status.md` after merging each task so the next agent session has accurate state without relying on chat memory.
