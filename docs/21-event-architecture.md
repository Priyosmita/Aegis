# 21 — Event & Reconciliation Architecture

> **Visual Reference:** See [diagrams/event-and-radar-flow.md](./diagrams/event-and-radar-flow.md).

## 1. Subscribed Forge Triggers

| Trigger Key | Forge Event(s) | Handler | Priority | Notes |
| :--- | :--- | :--- | :---: | :--- |
| `aegis-jira-trigger` | `avi:jira:updated:issue`, `avi:jira:created:issue`, `avi:jira:created:issuelink`, `avi:jira:deleted:issuelink` | `index.handleJiraEvent` | **P0** | Note: `avi:jira:updated:issuelink` does not exist in Forge; link edits handled via create/delete + issue update. |
| `aegis-confluence-trigger` | `avi:confluence:updated:page` | `index.handleConfluenceEvent` | **P1** | Detects Confluence policy page version bumps; flags `POLICY_DRIFT`. |
| `aegis-reconcile-trigger` | `scheduledTrigger` (`interval: hour`, optional `fiveMinute` during demo) | `index.handleScheduledReconcile` | **P0** | Reconciles governed projects, expires overdue approvals, catches any missed async events. |
| `aegis-sync-consumer` | Async Queue (`@forge/events`, `timeoutSeconds: 300`) | `index.handleSyncQueue` | **P0/P1** | Offloads multi-project full sync batches out of 25s UI resolver timeout. |

## 2. Delivery Semantics & Reliability Patterns

Forge product triggers provide **asynchronous, at-least-once delivery** with no strict global FIFO ordering under load. AEGIS handles this systematically:

1. **Idempotent Event Deduplication:** Compute `eventKey = evt:seen:<eventId || sha256(eventType + issueId + eventCreatedDate)>` in Forge KVS. Duplicate deliveries short-circuit cleanly.
2. **Version Monotonicity Guard:** Never rely blindly on event payload snapshots. Fetch the live issue from Jira REST v3 (`asApp()`) and compare live `fields.updated` against `graph_nodes.source_version`. Older out-of-order deliveries are ignored.
3. **Retry Strategy:** For transient Jira HTTP `429` or `5xx`, return/throw `InvocationError` (`@forge/events`) so Forge applies platform-managed retries (up to 4 attempts). For permanent `404` (deleted issue), mark `provenance.status = 'MISSING'` and run reverse-dependency invalidation.
4. **Loop Prevention:** When AEGIS itself executes a Jira transition or adds a governance comment, attach a correlation marker or track `actionRequestId` so the resulting `avi:jira:updated:issue` event refreshes the graph without triggering infinite recursive actions (AEGIS triggers NEVER auto-execute Jira mutations).

## 3. Closing the Asynchronous Gap

Because Forge triggers are asynchronous, AEGIS enforces a strict dual-layer guarantee:
- **Proactive Layer (Detective):** `aegis-jira-trigger` + `aegis-reconcile-trigger` update the graph, mark drifted approvals `STALE`, and alert users in Integrity Radar.
- **Synchronous Layer (Preventive):** `ActionGateway.executeAction()` ALWAYS refreshes live Jira state right before executing a transition, recomputing `evidenceFingerprint` synchronously — so even a 0-millisecond race before the async trigger fires CANNOT slip a stale approval past the gateway.
