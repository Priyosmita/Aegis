# 10 — Subsystem Specification: Organizational Graph

## 1. Purpose
Maintain a typed, directed, provenance-aware graph of verified organizational commitments across Jira projects (and Confluence policy documents in P1), supporting fast forward/reverse dependency traversal, cycle detection, incremental updates, and permission-aware retrieval.

## 2. Responsibilities
- Normalize Jira projects, issues, epics, releases (`fixVersions`), issue links (`Blocks`, `Depends on`, `Relates`), assignees, and Confluence policy pages into typed `GraphNode` and `GraphEdge` records.
- Preserve source, version, fetch timestamp, and epistemic status (`VERIFIED`, `INFERRED`, `STALE`, `MISSING`, `RESTRICTED`) on every node and edge.
- Maintain O(1) adjacency lookup for both outgoing (`sourceId -> edges`) and incoming/reverse (`targetId -> edges`) dependencies.
- Redact nodes and edges the requesting user cannot access before returning any graph payload.

## 3. Inputs & Outputs
- **Inputs:** Synced Jira issues/links (`JiraIssueDto[]`), Confluence policy metadata (P1), query parameters `{ rootNodeId, maxDepth (1..6), direction ('OUTGOING'|'INCOMING'|'BOTH'), edgeTypes?, callerAccountId }`.
- **Outputs:** `SubgraphView { nodes: RedactedGraphNode[], edges: GraphEdge[], cycles: string[][], truncated: boolean, redactedCount: number, staleCount: number }`.

## 4. Domain Models
Authoritative types defined in [08-domain-model.md](./08-domain-model.md) (`GraphNode`, `GraphEdge`, `Provenance`).

## 5. Interface Contracts
```typescript
export interface OrganizationalGraphEngine {
  traverse(
    snapshot: GraphSnapshot,
    options: {
      rootId: string;
      direction: 'OUTGOING' | 'INCOMING' | 'BOTH';
      maxDepth: number;      // Hard cap: 6
      maxNodes: number;      // Hard cap: 250
      edgeTypes?: EdgeType[];
    }
  ): TraversalResult;

  findCycles(snapshot: GraphSnapshot, startIds?: string[]): string[][];
  getReverseDependents(snapshot: GraphSnapshot, nodeId: string, maxDepth: number): string[];
  computeStaleness(node: GraphNode, nowIso: string, maxAgeMs: number): ProvenanceStatus;
}
```

## 6. Data Persistence
- Persisted in Forge SQL `graph_nodes` and `graph_edges` ([09-data-architecture.md](./09-data-architecture.md)).
- Reverse lookups leverage `INDEX idx_edges_reverse (cloud_id, target_id, edge_type)`.

## 7. Algorithms
- **Bounded BFS Traversal:** Breadth-first expansion from `rootId` tracking `visited: Set<string>` and `depth: Map<string, number>`. Terminates strictly at `maxDepth <= 6` or `maxNodes <= 250`, setting `truncated = true` if frontier remains.
- **Cycle Detection (Iterative Tarjan / 3-Color DFS):** Detects directed cycles (`WHITE`/`GRAY`/`BLACK`) across `BLOCKS` and `DEPENDS_ON` edges so Butterfly and Remediation never enter infinite loops; reports exact cycle chains (`['PAY-1', 'INFRA-2', 'PAY-1']`).
- **Incremental Upsert & Edge Diff:** On Jira issue update, recompute that issue's outgoing link set, diff against stored `graph_edges`, insert new edges, and delete removed edges cleanly without full-graph wipes.

## 8. State Transitions
Node provenance transitions: `VERIFIED` → `STALE` (when `now - fetchedAt > freshnessTtlMs`, default 15 min) → `VERIFIED` (on live refresh); `VERIFIED` → `MISSING` (on Jira 404 / deleted issue); any state → `RESTRICTED` (in caller-scoped view when `asUser()` denies read).

## 9. Failure Modes
| Failure Mode | Handling |
| :--- | :--- |
| Cyclic Jira issue links (`A blocks B blocks A`) | Detected by 3-color DFS; traversal terminates cleanly; cycle flagged as an Integrity Finding. |
| Deleted Jira issue still referenced by edge | Live fetch returns 404 → node marked `provenance.status = 'MISSING'`, never silently dropped from active approval checks. |
| Large Jira site (>1,000 issues) | Sync scoped to configured `governedProjects` + depth/node caps (`maxDepth=6`, `maxNodes=250`). |

## 10. Security Considerations
- **No Restricted Leakage ([ADR-008](./decisions/ADR-008-permission-aware-graph-and-tenant-isolation.md)):** Before returning a `SubgraphView` to UI or Rovo, `PermissionGuard` runs a batched `asUser()` JQL visibility query (`key in (...)`) against Jira REST v3. Any node absent from the caller's visible set is replaced with `{ id: opaqueHash, externalKey: 'RESTRICTED', title: 'Restricted Dependency', provenance: { status: 'RESTRICTED' } }`.
- Never embed raw Jira descriptions or comments inside graph nodes by default (reduces both storage bloat and prompt-injection exposure).

## 11. Performance Constraints
- In-memory BFS over 250 nodes / 600 edges completes in `< 3ms`.
- Batched SQL neighborhood load runs at most 3 indexed queries (`< 100ms`).

## 12. Dependencies
- Depends on `src/shared/types`, `src/adapters/jira` (sync & visibility), `src/adapters/storage-sql`.
- Consumed by Butterfly Engine, Policy Engine, Integrity Radar, Remediation Planner, and UI Graph Explorer.

## 13. Testing Requirements
- Unit tests: directed forward/reverse BFS, depth/node truncation, edge diffing.
- Property-based tests (`fast-check`): random graphs with arbitrary cycles always terminate and never duplicate visited nodes.
- Security tests: verify restricted issue titles, keys, assignees, and statuses never appear in redacted `SubgraphView`.

## 14. Acceptance Criteria
- Syncs 5 demo projects (~35 issues + cross-project links) into Forge SQL in `< 5s`.
- Correctly resolves reverse dependents (`SEC-42` → `REL-101`) in `< 50ms`.
- Redacts restricted dependencies cleanly with zero metadata leakage.
