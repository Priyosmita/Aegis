# 04 — Competitive Analysis

> **Verification Date:** 2026-12-18. All competitor descriptions are grounded in verified public product documentation and Atlassian Marketplace listings. AEGIS never claims a feature is unprecedented without evidence.

## 1. Competitive Landscape Overview

Existing tools solve **slices** of governance, workflow validation, portfolio dependencies, or AI security — none integrate **cross-project counterfactual simulation, Kleene 3-valued policy evaluation, cryptographically state-bound approvals, continuous stale-approval invalidation, deterministic remediation, and native Rovo/MCP execution gating** into one Forge-native loop.

## 2. Verified Competitor Matrix

| Product | Category | Verified Strengths | Verified Overlap with AEGIS | Structural Gaps & AEGIS Differentiation |
| :--- | :--- | :--- | :--- | :--- |
| **Atlassian Guard (Standard/Premium)** | Data security & AI governance | Sensitive data classification, Teamwork Graph connector controls, enhanced Rovo/MCP audit logs, DLP. | AI governance posture, audit visibility. | Governs *data access & connector posture*, not business-commitment validity, counterfactual impact simulation, or state-bound release approvals. **Complementary.** |
| **Native Rovo Studio Governance** | Platform AI admin controls | Restricts who can create/view agents, Editor/Manager roles, opt-in admin enablement for MCP & A2A. | Agent lifecycle & access control. | Does not perform cross-project dependency simulation, deterministic 3-valued policy gating, or approval invalidation when linked work reopens. **Complementary.** |
| **ScriptRunner for Jira (Adaptavist)** | Scripted workflow automation | Powerful Groovy/Jira-expression validators, listeners, custom automation across Jira. | Workflow transition validation, dependency checks. | Imperative script maintenance burden; no counterfactual Butterfly simulation UI, no hash-bound stale-approval invalidation lifecycle, no Rovo/MCP agent action gateway, no remediation planner. |
| **JMWE / Jira Workflow Toolbox (Appfire / Decadis)** | Low-code workflow extensions | Rich point-and-click & Nunjucks/boolean expression validators on workflow transitions. | Conditional validation on linked issues/fields. | Evaluates at transition moment only (binary pass/fail); lacks continuous post-approval invalidation (Integrity Radar), 3-valued `UNKNOWN` evidence handling, Confluence policy drift detection, and governed AI agent tools. |
| **Approval Gate / Approval Flow** | Jira approval add-ons | Human-in-the-loop sign-off panels in Jira, workflow validator integration, approval audit trail. | Multi-step approvals, SoD concepts. | Approvals are static issue sign-offs rather than cryptographically bound to cross-project `evidenceFingerprint` snapshots with automatic drift invalidation and counterfactual blast-radius graphs. |
| **ReleaseProof (SBS Deutschland)** | Deterministic release readiness | Deterministic Jira Cloud checks across blockers, dependencies, approvals, and evidence with printable handover reports; no external AI. | Deterministic release checks, evidence reports. | Focuses on point-in-time readiness scoring/reporting rather than an active Action Gateway for Rovo/MCP agents, continuous event-driven approval invalidation, or counterfactual scenario simulation. |
| **Release Governance & Management for Jira** | Release & CAB orchestration | Version gates, release calendars, compliance checklists, deployment tracking. | Release gates and compliance checklists. | Primarily release-tracking workflow UI; lacks generalized typed organizational graph, Kleene 3-valued policy DSL, rogue-agent execution safety, and automated remediation search. |
| **Jira Plans / BigPicture** | Portfolio & dependency planning | Visualizes roadmaps, capacity, Gantt charts, and finish-to-start cross-project dependencies. | Cross-project dependency visualization. | Planning & scheduling tools — not execution gateways, policy-as-code engines, approval invalidators, or AI agent safety boundaries. |
| **Zenity** | Enterprise AI Agent Security (AISPM) | Cross-SaaS AI agent discovery, posture management, runtime guardrails across low-code/AI platforms. | Autonomous AI agent governance & prompt-injection awareness. | External enterprise security platform outside Atlassian; does not run Forge-natively inside Jira/Confluence with deep Jira dependency graphs, counterfactual release simulation, or native Jira workflow/approval lifecycles. |

## 3. Relevant Public Codegeist Submissions (Verified 2024–2025 Winners)

Studying recent Atlassian Codegeist winners reveals what judges consistently reward:
- **Codegeist 2025 — *Secure Notes for Jira* (Tempo, 1st Place Software Teams):** Won on genuine enterprise security rigor (client-side encryption, audit trails, Rovo integration) — proving judges value real security engineering over gimmicky AI wrappers.
- **Codegeist 2025 — *Frank.* (Avisi Apps, 1st Place Business Teams) & *FleetOps* (Deiser, 1st Place Specialized Industries):** Won on deep native Atlassian integration (Jira + Confluence + Assets + Rovo) solving concrete operational workflows.
- **Codegeist 2024 — *Runbook Rabbit* & *Campaign Analyzer*:** Won by combining Forge UI + Jira context + Rovo actions cleanly.

## 4. AEGIS's Demonstrable Competitive Advantage

1. **Unified Closed Loop:** Context Graph → Butterfly Simulation → 3-Valued Policy Engine → Action Gateway → Integrity Radar Invalidation → Remediation Planner → Hash-Chained Evidence Ledger.
2. **State-Bound Living Approvals:** Unlike static checkboxes, an AEGIS approval is cryptographically invalidated the moment its underlying security/QA/policy evidence drifts — both proactively (Radar) and synchronously at execution time (Gateway).
3. **Deterministic AI Agent Safety:** Treats Rovo and MCP agents as *untrusted proposers* governed by deterministic TypeScript engines rather than trusting LLM prompt compliance.
4. **100% Forge-Native ("Runs on Atlassian"):** Zero external cloud servers, zero external LLM billing keys, installation-isolated storage.
