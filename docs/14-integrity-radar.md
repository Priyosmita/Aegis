# 14 — Subsystem Specification: Integrity Radar

> **Visual Reference:** See [diagrams/event-and-radar-flow.md](./diagrams/event-and-radar-flow.md).

## 1. Purpose
Continuously monitor Jira work items, issue links, and Confluence policy pages (P1) to detect organizational drift, automatically invalidate approvals whose underlying evidence changed, and maintain a deduplicated Risk Inbox.

## 2. Responsibilities
- Process Forge Jira product triggers (`avi:jira:updated:issue`, `avi:jira:created:issue`, `avi:jira:created:issuelink`, `avi:jira:deleted:issuelink`) and P1 Confluence trigger (`avi:confluence:updated:page`).
- Run scheduled reconciliation (`scheduledTrigger`) and on-demand manual reconciliation ("Scan Now") to close any missed/delayed event gaps.
- Perform reverse-dependency traversal from changed nodes to discover affected governed targets and active approvals.
- Transition impacted `APPROVED` or `PENDING_APPROVAL` records to `STALE` with explicit root-cause details.
- Upsert deduplicated `IntegrityFinding` records and auto-resolve them when drift clears.

## 3. Inputs & Outputs
- **Inputs:** Forge product event payload `{ eventType, cloudId, issueId/key | linkId | pageId, eventCreatedDate }` OR scheduled/manual sweep request `{ projectKeys? }`.
- **Outputs:** `RadarSweepResult { processedNodes: number, invalidatedApprovals: string[], findingsOpened: number, findingsResolved: number, durationMs: number }`.

## 4. Domain Models
See `IntegrityFinding` in [08-domain-model.md](./08-domain-model.md).

## 5. Interface Contracts
```typescript
export interface IntegrityRadarService {
  handleJiraIssueChange(event: NormalizedJiraEvent): Promise<RadarSweepResult>;
  handleJiraLinkChange(event: NormalizedLinkEvent): Promise<RadarSweepResult>;
  handleConfluencePageChange(event: NormalizedConfluenceEvent): Promise<RadarSweepResult>; // P1
  runReconciliationSweep(cloudId: string, projectKeys?: string[]): Promise<RadarSweepResult>;
  acknowledgeFinding(findingId: string, ctx: TrustedInvocationContext): Promise<void>;
}
```

## 6. Data Persistence
- Reads `graph_edges` (reverse index `idx_edges_reverse`), `approval_evidence_refs` (`idx_ref_node`), `approvals`, `policies`.
- Writes `graph_nodes`, `graph_edges`, `approvals`, `action_requests`, `integrity_findings` (`UNIQUE idx_find_dedupe`), `evidence_ledger`.
- Uses KVS `evt:seen:<eventId>` for at-least-once deduplication.

## 7. Algorithms
1. **At-Least-Once Deduplication & Out-of-Order Guard:**
   - Check KVS `evt:seen:<eventId>`; if present, skip cleanly.
   - Fetch live issue state from Jira REST v3 (`asApp()`); compare live `fields.updated` against stored `graph_nodes.source_version`. Ignore stale out-of-order payloads older than stored version.
2. **Incremental Graph Refresh:** Upsert changed node and diff its issue links into `graph_edges`.
3. **Reverse Impact Discovery:**
   - Query `approval_evidence_refs` for `referenced_node_id = changedNodeId` (direct hit, O(log N)).
   - Run reverse BFS (`INCOMING`, depth ≤ 4) from `changedNodeId` to catch newly linked blockers affecting governed release/incident targets.
4. **Approval Invalidation:**
   - For each active (`APPROVED` or `PENDING_APPROVAL`) `ActionRequest` impacted: recompute live `evidenceFingerprint`.
   - If fingerprint differs OR re-evaluation verdict degrades from `ALLOW`/`REVIEW` to `BLOCK`:
     - Set `approval.decision = 'STALE'`, `action_request.status = 'STALE'`, `invalidation_reason = "Dependency SEC-42 changed status Done -> Reopened"`.
     - Append `APPROVAL_INVALIDATED` to Evidence Ledger.
5. **Deduplicated Finding Upsert:**
   - Construct deterministic `dedupeKey = sha256(findingType + '|' + targetNodeId + '|' + relatedPolicyOrApprovalId)`.
   - If violation exists: `INSERT ... ON DUPLICATE KEY UPDATE last_seen_at = ?, status = IF(status='RESOLVED','OPEN',status)`.
   - If previously open finding now passes policy: set `status = 'RESOLVED'`, `resolved_at = nowIso`.

## 8. State Transitions
See `IntegrityFinding` state machine in [diagrams/approval-state-machine.md](./diagrams/approval-state-machine.md).

## 9. Failure Modes
- **Delayed/Dropped Forge Event:** Explicitly acknowledged as a platform characteristic. Mitigated by (a) scheduled reconciliation sweeps and (b) mandatory synchronous live revalidation in Action Gateway ([13-action-gateway.md](./13-action-gateway.md)).
- **Missing `avi:jira:updated:issuelink`:** Handled by tracking `created:issuelink`, `deleted:issuelink`, and `updated:issue`.
- **Transient Jira 429/5xx in trigger:** Throw `InvocationError` from `@forge/events` to trigger platform-managed exponential retry (up to 4 attempts).

## 10. Security Considerations
- Background triggers execute via `asApp()`, so Radar **never** pushes restricted issue titles into public Jira comments or unfiltered notifications. Finding summaries displayed in UI pass through `PermissionGuard` redaction for the viewing user.

## 11. Performance Constraints
- Single issue trigger processes in `< 1.2s` (55s trigger timeout).
- Scheduled reconciliation processes projects in bounded batches (`max 100 issues/page`, `timeoutSeconds: 300`).

## 12. Dependencies
- Depends on `JiraAdapter`, `ConfluenceAdapter` (P1), `OrganizationalGraphEngine`, `PolicyEngine`, `ApprovalService`, `LedgerService`.

## 13. Testing Requirements
- Unit tests for out-of-order event rejection, duplicate event idempotency, reverse-index invalidation, and auto-resolution.
- Integration test: simulate `avi:jira:updated:issue` moving `SEC-42` from `Done` → `Reopened` and assert `REL-101` approval transitions to `STALE` and exactly 1 deduplicated finding opens.

## 14. Acceptance Criteria
- Reopening `SEC-42` in Jira marks `REL-101`'s active approval `STALE` and surfaces an actionable Critical finding in Integrity Radar automatically (and via manual scan).
- Never claims instantaneous blocking for async events anywhere in UI or docs.
