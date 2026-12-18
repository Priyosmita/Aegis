# 30 — Codegeist 2026 Hackathon Strategy

> **Verified Official Details (Checked 2026-12-18):**
> - **Competition:** Codegeist 2026 — *"Build with context. Ship with confidence."* ([codegeist2026.devpost.com](https://codegeist2026.devpost.com/))
> - **Submission Deadline:** **December 22, 2026, 12:00 PM PST** (Dec 23, 2026, 01:30 AM IST)
> - **Judging Period:** January 5 – February 3, 2027
> - **Winners Announced:** On or around February 15, 2027
> - **Total Prize Pool:** $120,000 USD ($15k 1st / $8k 2nd / $5k 3rd per category + Team 2027 tickets + $1,500 bonus prizes)

## 1. Category & Bonus Prize Positioning

- **Primary Category Recommendation:** **Apps for Software Teams** *(Alternative: **Apps for Specialized Industries** framed around Regulated Fintech/Healthcare release compliance — recommend confirming with team before Devpost submission; **Apps for Software Teams** is the most natural home for Jira/Rovo release & AI agent governance).*
- **Target Bonus Prizes ($1,500 each):**
  1. **Best Rovo Agents** — Native `rovo:agent` (`AEGIS Guardian`) backed by 8 deterministic tools.
  2. **Best Atlassian MCP App** — Native `rovo:mcp` (`AEGIS Governance MCP Server`) exposing deterministic execution safety to Rovo Studio & external MCP clients.
  3. **Best Teamwork Graph Integration** *(Optional P1 stretch — only select on Devpost if live `requestTeamworkGraph` enrichment is verified working on the dev site!)*.

## 2. Winning Against Codegeist Judging Criteria

| Judging Criterion | What Separates a Top-10 Entry from the Overall Winner | How AEGIS Delivers It |
| :--- | :--- | :--- |
| **Technological Implementation** | Genuine, non-trivial Forge architecture (not a thin LLM prompt wrapper); clean runtime/storage engineering; zero hardcoded fakes. | Pure deterministic TypeScript engines (Graph, Butterfly, Kleene 3-valued Policy DSL, Topological Remediation), Forge SQL + KVS leases, real Jira REST v3 transitions, live event-driven stale-approval invalidation, SHA-256 hash-chained ledger. |
| **Design & UX** | Feels like an Atlassian/Linear-grade product judges would pay for tomorrow — coherent Global Page + contextual Issue Panel + Dark/Light sync. | Monochromatic Linear-inspired design system, interactive `@xyflow/react` Butterfly graph, zero AI-slop aesthetics, `view.theme.enable()`, crisp Issue Panel card. |
| **Potential Impact** | Solves a painful, urgent enterprise problem backed by real 2026 context (autonomous AI agents operating under inherited permissions). | Directly addresses 2026 enterprise reality (post-RovoBlast / PromptArmor awareness) while complementing Atlassian Guard and solving everyday cross-project release drift. |
| **Innovation & Creativity** | Unifies concepts usually fragmented across 4 tools into a cohesive novel primitive. | **Living, cryptographically state-bound approvals + counterfactual Butterfly simulation + 3-valued `UNKNOWN` fail-closed governance.** |
| **Presentation & Clarity** | Tight <5-minute video showing real live execution, zero rambling, crystal-clear judge test instructions. | 4-minute 30-second scripted live walkthrough of the MeridianPay 15-step arc + one-click Demo Seeder for judges. |

## 3. Demo Video Storyboard (Target: 4m 30s — Under 5m Cap)

- **0:00–0:35 — The Problem:** Permissions aren't governance. Show real 2026 context: cross-project dependencies silently reopen AND AI agents act inside valid user permissions.
- **0:35–1:15 — Architecture & Living Graph:** Open AEGIS Jira Global Page & `REL-101` Issue Panel; show MeridianPay's live 5-project Organizational Graph and published 3-valued policies.
- **1:15–2:00 — Phase 1 (Approve):** Agent requests `REL-101 -> Approved`; Butterfly simulates zero-mutation impact; `@SecurityLead` (real 2nd account) grants cryptographically bound approval `(A1, H1)`.
- **2:00–3:10 — Phase 2 (The "Whoa" Moment — Drift & Rogue-Agent Block):** Reopen `SEC-42` live in Jira → Integrity Radar flips `REL-101` approval to **`STALE`** → Agent (with synthetic prompt-injection override attempt) tries to execute → Action Gateway live-revalidates `H2 != H1`, **BLOCKS** execution, Butterfly renders 3-hop blast radius, Rovo Guardian explains *why*, Remediation Planner outputs exact fix steps.
- **3:10–4:00 — Phase 3 (Genuine Fix & Verified Execution):** Resolve `SEC-42` → fresh approval `(A1, H3)` → Gateway transitions live Jira `REL-101` to `Approved`, verifies live status, opens Evidence Ledger & clicks **"Verify Hash Chain" (Green)** + shows 4-tier honest Coverage Map.
- **4:00–4:30 — Enterprise Vision:** 100% Forge-native, zero external servers, complements Atlassian Guard, ready for enterprise rollout.

## 4. Submission Checklist (Complete 4+ Hours Before Deadline)
- [ ] Production Forge deployment verified (`forge lint` = 0 errors, `forge deploy -e production`).
- [ ] Working Forge install link tested on a **fresh** Jira Cloud test site.
- [ ] Clear judge walkthrough & 1-click Demo Seeder documented in Devpost & `README.md`.
- [ ] Demo video uploaded (< 5 min, 1080p, crisp audio, zero sensitive tokens visible).
- [ ] Category + verified Bonus Prizes accurately selected on Devpost.
- [ ] All code, diagrams, and documentation clean (zero secrets in Git history!).
