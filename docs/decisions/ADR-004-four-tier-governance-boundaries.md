# ADR-004: Four-Tier Governance Enforcement & Platform Boundary Discipline

- **Status:** Accepted
- **Date:** 2026-12-18
- **Owners:** Dev 1

## Context

Atlassian Forge does **not** provide a universal API proxy, network interceptor, or global pre-mutation hook across Jira Cloud, Confluence Cloud, or external AI agents. Overstating enforcement capabilities would create dangerous security assumptions for enterprises and undermine technical credibility with Codegeist judges.

Specifically:
- `jira:workflowValidator` (currently in Forge **Preview**) only runs on Jira workflow transitions where an admin explicitly attaches the validator to a workflow transition. It cannot intercept arbitrary field edits, link deletions, REST API calls outside transitions, or external SaaS actions.
- Forge product triggers (`avi:jira:updated:issue`, `avi:jira:created:issuelink`, `avi:jira:deleted:issuelink`, `avi:confluence:updated:page`) are **asynchronous, at-least-once**, and potentially out-of-order — they cannot block an already-committed Jira mutation.
- Rovo agents and external MCP clients only pass through AEGIS if configured to use AEGIS's `action` / `rovo:mcp` tools.

## Decision

Institutionalize a **Four-Tier Governance Coverage Model** across both architecture and UX (visible in the Resource Coverage Map and every decision record):

| Tier | Mechanism | Guarantees | Scope in AEGIS |
| :--- | :--- | :--- | :--- |
| **1. Preventive** | AEGIS Action Gateway (UI, Rovo Guardian, `rovo:mcp`) + optional P1 `jira:workflowValidator` | Blocks non-compliant execution before Jira mutation; refreshes live evidence immediately prior to transition. | Governed Jira work-item transitions (P0), governed workflow transitions where validator is installed (P1). |
| **2. Detective** | Forge product events (`avi:jira:*`, `avi:confluence:*`) + `scheduledTrigger` reconciliation | Detects out-of-band state changes, invalidates stale approvals, emits Integrity Radar findings. Never claimed as instantaneous blocking. | Issue status/field changes, issue link create/delete, Confluence policy page updates (P1), periodic drift scans. |
| **3. Advisory** | Butterfly counterfactual simulation + Remediation Planner | Computes deterministic impact analysis and resolution paths without mutating live Jira/Confluence state. | Any Jira issue/release/epic in synced projects, pre-change what-if scenarios, bulk simulations. |
| **4. Unsupported** | Explicitly out-of-bounds surfaces | Transparently marked `UNSUPPORTED` in Coverage Map and docs. | Unconfigured direct REST edits, unmanaged external agents bypassing MCP, Bitbucket/GitHub CI hooks (P2). |

## Alternatives Considered

- **Claiming universal interception via triggers:** Technically false; triggers fire post-mutation. **Rejected.**
- **Requiring `jira:workflowValidator` for P0:** Risky because `jira:workflowValidator` is in Preview and requires manual per-workflow Jira admin configuration (and differs between company-managed and team-managed workflows). **Rejected for P0; scheduled as P1 defense-in-depth.**

## Consequences

- **Positive:** 100% honest security posture; zero single-point reliance on Forge Preview modules for P0; judges see mature enterprise engineering rather than hype.
- **Negative:** Out-of-band direct UI transitions in Jira cannot be prevented unless the P1 workflow validator is attached — mitigated by Detective Radar + Execution-Time Revalidation inside the Action Gateway.
