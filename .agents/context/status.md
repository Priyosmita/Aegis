# AEGIS — Live Project Status & Active Context

> **Last Updated:** 2026-12-20 (v3.0.0 Deployed & Verified Live on `one-atlas-y3b4h.atlassian.net` — Polish Pass Complete)
> **Current Phase:** **LIVE ON `development` (`FORGE_LIVE`) — READY FOR RE-DEPLOY & CODEGEIST DEMO**

## 1. Completed Milestones
- [x] Repository & local environment audited (`aegis/` repo, Forge App ID `ari:cloud:ecosystem::app/8189a387-d72a-4b40-99ab-79e594cb5ac4`, Node `v24.15.0`, npm `11.12.1`).
- [x] Official 2026 Atlassian Forge, Jira REST v3, Confluence REST v2, Rovo/MCP, Teamwork Graph, Guard, Varonis RovoBlast, PromptArmor, Competitor, and Codegeist 2026 research verified.
- [x] All 8 ADRs authored in `docs/decisions/`, 6 Mermaid diagrams in `docs/diagrams/`, 35 specs in `docs/00`–`34`, and `tasks.md` 2-day sprint plan created.
- [x] Shared canonical TypeScript contracts authored in `src/shared/types/index.ts`.
- [x] **Frontend Track Complete (`FE-01`–`FE-13`):** Full Vite + React 19 + TS + Tailwind v4 + `@xyflow/react` Custom UI in `static/aegis-ui/` (11 Global Page views + Issue Panel + Forge Bridge/Local MeridianPay simulator). Verified with zero errors via `tsc -b && vite build`.
- [x] **UI Polish & Multi-Tab Redesign (`031a911`):** Atomic `useReducer` workspace tab bar, studio dotted graph canvas with attribution removed, bespoke geometric glyphs, viewport-locked collapsed rail, mobile drawer, dismissible Issue Panel modal, custom `PillSelect` chevrons.
- [x] **Frontend Bridge & P1 Hooks Wired:** Created `src/api/bridge.ts` and `src/hooks/useAegisData.ts` (TanStack Query + `invokeBridgeOrFallback`), updated `App.tsx`, added Confluence Page ID linker + drift banner in `PolicyStudioPage.tsx`, and added live Jira project sync + role assignment form in `SettingsPage.tsx`.
- [x] **Live Deployment Verified:** `aegis` `v3.0.0` deployed to `development` (Runs on Atlassian eligible) and upgraded on `one-atlas-y3b4h.atlassian.net`. Confirmed `FORGE_LIVE` bridge mode on `jira:globalPage` (dark mode) and live `jira:issuePanel` on `ITO-9540` (light mode).
- [x] **Backend Polish Pass (`BE-07`–`BE-13`):** Added `revokeApproval`, `exportEvidenceLedger` (with OWASP CSV formula-injection neutralization), `compareButterflyScenarios`, `detectPolicyConflicts`, `runAgentHarnessTool` (8 tools + prompt-injection test), `issuelink` event triggers, and bumped `jira:issuePanel` `viewportSize` to `large`.

## 2. Active Milestone (Completed — Ready for Live Jira Deploy Gate `INT-01`)
- [x] **Backend P0 Core & Integration (`SH-01`–`BE-11`):**
  - Strict `tsconfig.json`, `vitest.config.ts`, `zod`, `@forge/kvs`, `esbuild` bundling `src/index.ts` → `dist/index.js`.
  - Pure domain engines (`src/domain/crypto/`, `graph/`, `policy/` + 5 MeridianPay templates, `butterfly/`).
  - Repository ports (`src/domain/ports/`), Forge KVS + in-memory repos (`src/adapters/storage-kvs/`), Jira REST v3 adapter (`src/adapters/jira/`), MeridianPay fixture (`src/shared/fixtures/meridianpay.ts`).
  - `AegisGovernanceService` (`src/application/governance-service.ts`) enforcing server-side AuthZ, Separation of Duties, KVS execution leases, idempotency, rate limits, Integrity Radar invalidation, and SHA-256 hash-chained Evidence Ledger.
  - Forge resolvers & event/scheduled triggers wired in `src/index.ts` and `manifest.yml` (`jira:globalPage`, `jira:issuePanel` preserving `aegis-hello-world-panel`, `trigger`, `scheduledTrigger`, `resources.main.path: static/aegis-ui/dist`, P0 scopes `read:jira-work`, `write:jira-work`, `read:jira-user`, `storage:app`, App ID preserved).
  - Verification passed: `tsc --noEmit` (0 errors), `vitest run` (8/8 tests passing including MeridianPay 15-step flagship flow), `esbuild` (`dist/index.js`, 10ms), frontend `tsc -b && vite build` (1.12s, 0 errors).

## 3. Active Blockers & Unresolved Decisions (Require User Input)
1. **Local Forge CLI & Dev Site Details:** `forge` binary was not on default shell PATH (`npx @forge/cli` works as fallback); confirm target dev site URL, whether Confluence & Rovo are licensed on that site, and whether demo projects are company-managed or team-managed.
2. **Git Remote & Branch Setup:** Configured `origin` → `https://github.com/Priyosmita/Aegis.git` on default branch `main` (initial commit pushed).
3. **Codegeist Primary Category Choice:** Confirm **Apps for Software Teams** (recommended) vs **Apps for Specialized Industries** (regulated fintech framing).
4. **Designated Release Owner:** Confirm Dev 1 (or Dev 2) as sole owner of shared `development`/`production` Forge deploys and `manifest.yml` final merges.
5. **Forge SQL Smoke Gate:** Validate `@forge/sql` provisioning in T-003 before writing full SQL repositories (KVS fallback ready if blocked).
6. **Issue Panel Key Preservation:** Confirm whether to retain existing manifest key `aegis-hello-world-panel` (avoids panel migration flicker) or rename cleanly to `aegis-issue-panel` during T-010.

## 4. Hard Deadline Tracker
- **Codegeist 2026 Submission:** `2026-12-22 12:00 PM PST` (`2026-12-23 01:30 AM IST`)
- **Target P0 Freeze:** End of Day 2 (`2026-12-20`)
- **Target P1 Freeze:** End of Day 3 (`2026-12-21`)
- **Target Submission Buffer:** ≥ 4 hours before deadline on `2026-12-22`
