# 34 — Verified Source References

> All sources below were verified on **2026-12-18** against official Atlassian documentation, Devpost, and primary security disclosures. Any capability whose runtime behavior on our specific dev site has not yet been executed is explicitly marked `Untested on Dev Site` in [06-platform-capabilities.md](./06-platform-capabilities.md).

## 1. Competition & Hackathon Rules
| Reference | URL | Verified Date | Key Findings Recorded |
| :--- | :--- | :---: | :--- |
| Codegeist 2026 Devpost | https://codegeist2026.devpost.com/ | 2026-12-18 | Deadline Dec 22, 2026 12:00 PM PST; $120k pool; 3 categories (Software Teams, Business Teams, Specialized Industries); $1.5k bonus prizes (Best Rovo Agents, Best Atlassian MCP App, Best Teamwork Graph Integration, Best Marketplace Published App); Forge mandatory. |
| Past Codegeist Winners (2024–2025) | https://devpost.com/ | 2026-12-18 | Verified 2025 winners (*Secure Notes for Jira*, *Frank.*, *FleetOps*) and 2024 winners (*Runbook Rabbit*, *Campaign Analyzer*, *Capable Images*). |

## 2. Atlassian Forge Platform & Modules
| Reference | URL | Verified Date | Key Findings Recorded |
| :--- | :--- | :---: | :--- |
| Forge Platform Overview | https://developer.atlassian.com/platform/forge/ | 2026-12-18 | Node.js 22/24/26 runtimes; `arm64`; `512MB` default memory (configurable up to `1024MB`); Custom UI `view.theme.enable()`. |
| Forge Manifest Modules | https://developer.atlassian.com/platform/forge/manifest-reference/modules/ | 2026-12-18 | `jira:globalPage`, `jira:issuePanel`, `trigger`, `scheduledTrigger`, `rovo:agent`, `action`, `rovo:mcp`, `jira:workflowValidator`. |
| Forge Quotas & Limits | https://developer.atlassian.com/platform/forge/platform-quotas-and-limits/ | 2026-12-18 | Timeouts: 25s UI resolvers, 55s web/Rovo actions, up to 900s async/scheduled triggers; KVS 1,000 RPS / 4,000 RPM (10 KB block) / 240 KiB value / 500-char key / 25 ops tx; SQL 128 MiB dev / 256 MiB staging / 1 GiB prod / 200 tables / 150 DML RPS / 16 MiB query mem / 62.5s/min budget / 5s SELECT / 10s DML / no FKs. |
| Forge Hosted Storage | https://developer.atlassian.com/platform/forge/storage/ | 2026-12-18 | Per-installation isolated KVS, Custom Entities (50 attrs, 7 indexes), and Forge SQL (TiDB/MySQL-compatible; unsupported in AGC). |
| Forge Product Events | https://developer.atlassian.com/platform/forge/events/ | 2026-12-18 | Async, at-least-once delivery; `avi:jira:updated:issue`, `created:issuelink`, `deleted:issuelink` (no `updated:issuelink`); `avi:confluence:updated:page`; `InvocationError` retries up to 4x. |
| Forge `jira:workflowValidator` | https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-workflow-validator/ | 2026-12-18 | **Preview** phase; supports `projectTypes: ['company-managed', 'team-managed']` (defaults to company-managed); Jira expressions or Lambda functions (config pages for Lambda restricted to new workflow editor). |
| Forge `rovo:agent` | https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-agent/ | 2026-12-18 | Declares `prompt`, `conversationStarters`, `actions`, `skills`, `followUpPrompt`; inherits invoking user context (`principal.accountId`). |
| Forge `rovo:mcp` | https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-mcp/ | 2026-12-18 | Max 1 `rovo:mcp` module per app; exposes `action` keys in `tools`; requires `app.rovo` (`name`, `description`) metadata. |
| Forge App Compatibility | https://developer.atlassian.com/platform/forge/app-compatibility/ | 2026-12-18 | Multiple-app compatibility supports Jira + Confluence on same site (`required` + `optional` apps). |
| Teamwork Graph API | https://developer.atlassian.com/platform/teamwork-graph/ | 2026-12-18 | **Preview** API; `requestTeamworkGraph` in `@forge/bridge` and `@forge/api` (`asUser()`). Used strictly as optional P1 enrichment. |

## 3. Product REST APIs & Design System
| Reference | URL | Verified Date | Key Findings Recorded |
| :--- | :--- | :---: | :--- |
| Jira Cloud REST API v3 | https://developer.atlassian.com/cloud/jira/platform/rest/v3/ | 2026-12-18 | `/rest/api/3/search/jql` (token pagination), `/rest/api/3/issue/{key}/transitions`, `/rest/api/3/issueLinks`, `/rest/api/3/mypermissions`; scopes `read:jira-work`, `write:jira-work`. |
| Confluence Cloud REST API v2 | https://developer.atlassian.com/cloud/confluence/rest/v2/ | 2026-12-18 | `/wiki/api/v2/pages/{id}`, `/wiki/api/v2/pages/{id}/versions` (cursor pagination); scopes `read:page:confluence`, `write:page:confluence`. |
| Atlassian Design System | https://atlassian.design/ | 2026-12-18 | Design tokens & `data-color-mode` light/dark synchronization via `view.theme.enable()`. |

## 4. Security Research & Competitor Verification
| Reference | URL | Verified Date | Key Findings Recorded |
| :--- | :--- | :---: | :--- |
| Atlassian AI Trust & Guard | https://www.atlassian.com/platform/ai-trust/ | 2026-12-18 | Permission inheritance, zero LLM training on customer data, Atlassian Guard DLP/connector controls/audit logs, Rovo Studio creation & MCP/A2A admin controls. |
| Varonis — RovoBlast | https://www.varonis.com/blog/rovoblast | 2026-12-18 | Disclosed Aug 2026 (`rovoChatPrompt` parameter-to-prompt → ResearchAgent data exfiltration); **patched by Atlassian July 8, 2026**. |
| PromptArmor — Rovo Indirect Prompt Injection | https://www.promptarmor.com/ | 2026-12-18 | Disclosed Aug 2026; zero-click content-borne indirect prompt injection via poisoned documents/Confluence pages. |
| Marketplace Competitors | https://marketplace.atlassian.com/ & https://www.zenity.io/ | 2026-12-18 | Verified capabilities of ScriptRunner, JMWE, Jira Workflow Toolbox, Approval Gate, ReleaseProof, Jira Plans, BigPicture, and Zenity AISPM. |
