# 33 — Technical Debt & Post-Hackathon Backlog

To ship a high-craft, zero-mock submission before the **December 22, 2026** Codegeist deadline, the following bounded engineering trade-offs are intentionally tracked for post-hackathon resolution:

| ID | Area | Accepted Hackathon Trade-Off | Post-Codegeist Remediation | Target |
| :--- | :--- | :--- | :--- | :---: |
| **TD-01** | Graph Storage Scale | Single-installation Forge SQL neighborhood loads scoped to configured `governedProjects` (`maxNodes=250` per traversal). | Introduce partitioned project sync queues, incremental materialized reverse-dependency views, and cursor-streamed graph rendering for 10,000+ issue sites. | P2 |
| **TD-02** | Distributed Locking | Forge KVS short-TTL lease + atomic SQL `WHERE status='APPROVED'` conditional update for concurrent execution safety. | Evaluate native transactional row locking (`SELECT ... FOR UPDATE`) patterns in Forge SQL once verified under high concurrency benchmarks. | P2 |
| **TD-03** | Governed Action Catalog | P0 focuses deeply on `JIRA_TRANSITION_ISSUE` (release approval, incident closure, task completion) and `JIRA_CREATE_REMEDIATION_TASK`. | Expand typed Action Gateway schemas to Jira field/deadline mutations, bulk release trains, Confluence page publication gates, and JSM Change Calendar checks. | P2 |
| **TD-04** | Policy DSL Expressiveness | Structured JSON AST with 11 core operators (depth ≤ 8) covering release, security, QA, incident, SoD, freshness, and Confluence version checks. | Add temporal window predicates, Jira Assets/JSM SLA attributes, and external CI/CD evidence attestations (Bitbucket/GitHub PR checks). | P2 |
| **TD-05** | E2E Browser Automation | Focus on Vitest unit/property/contract/security/15-step integration + live Jira Cloud smoke tests; Playwright E2E deferred if iframe auth adds Day-3 friction. | Add automated Playwright harness against standalone Vite harness + Forge tunnel smoke suite in CI. | P2 |
| **TD-06** | AGC Compatibility | Primary persistence targets Forge SQL (unsupported on Atlassian Government Cloud). | Promote the KVS + Custom Entities fallback adapter to a first-class configurable storage driver for AGC tenants. | P2 |
| **TD-07** | Legacy Template Cleanup | Existing `static/hello-world/` retained untouched during planning phase. | Remove `static/hello-world/` completely once `static/aegis-ui/` replaces it cleanly in `manifest.yml` (Task T-004 / T-010). | P0 |
