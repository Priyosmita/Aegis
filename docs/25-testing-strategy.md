# 25 — Testing & Verification Strategy

## 1. Testing Pyramid

| Layer | Tooling | Target Location | Speed | Scope & Requirements |
| :--- | :--- | :--- | :---: | :--- |
| **1. Pure Domain Unit Tests** | Vitest | `tests/unit/` | `< 1s` | 100% deterministic coverage of Graph (BFS/reverse/cycles), Butterfly (immutability/propagation/scoring), Policy Engine (Kleene 3-valued tables/all operators), Remediation Planner (topological ranking), Canonical SHA-256 & Ledger Hash Chain. |
| **2. Property-Based Tests** | Vitest + `fast-check` | `tests/property/` | `< 3s` | (a) Random cyclic graphs always terminate within bounds; (b) `UNKNOWN` evidence NEVER produces `ALLOW` for any `MANDATORY` policy; (c) Canonical JSON fingerprints are invariant to object key/edge permutation. |
| **3. Contract Tests** | Vitest + Zod | `tests/contract/` | `< 2s` | Validate every UI resolver and Rovo/MCP `action` schema for valid inputs, missing fields, and forbidden client identity spoofing fields. |
| **4. Security & Adversarial Tests** | Vitest | `tests/security/` | `< 2s` | Prompt-injection strings in rationale/issue titles, self-approval SoD bypass attempts, parameter swap after approval, replay of `CONSUMED` approval, restricted node leakage checks, CSV formula-injection checks, rate-limit burst blocking. |
| **5. End-to-End Integration Tests** | Vitest + In-Memory SQL/Fake Jira | `tests/integration/` | `< 4s` | Automated execution of the **entire 15-step MeridianPay flagship scenario** verifying every state transition, stale invalidation, synchronous live revalidation block, remediation, verified transition, and hash-chain verification! |
| **6. Live Forge Dev-Site Smoke Tests** | `forge lint` + Real Jira Cloud | Manual / Scripted Checklist | `5 min` | Verify `forge lint` passes 0 errors, `jira:globalPage` & `jira:issuePanel` render in Light & Dark modes, live Jira sync + transition executes on real issues, Jira trigger invalidates approval on real reopen, and `forge logs` shows zero unhandled exceptions. |

## 2. CI / Quality Gates (GitHub Actions)

Every Pull Request into `main` must pass:
1. `npm run typecheck` (`tsc --noEmit` across backend + `static/aegis-ui`)
2. `npm run lint` (ESLint including architectural boundary rule forbidding `@forge/*` inside `src/domain/**`)
3. `npm run test` (Vitest unit + property + contract + security + 15-step integration)
4. `npm run build:ui` (Vite production bundle verifying zero broken imports)
5. `npx @forge/cli lint` (when Forge manifest changes — validates `manifest.yml` syntax & scopes locally)

## 3. Definition of Done (Per Feature PR)
- All shared Zod schemas updated and exported cleanly.
- Relevant unit/contract/security tests added and passing.
- No hardcoded Jira site IDs, project keys, or status names inside core engines.
- No `console.log` of tokens, headers, or raw issue descriptions.
- At least one peer review (Dev 1 ↔ Dev 2) for shared contract or security-boundary changes.
