# 09 — Data Architecture & Storage Specification

> **Authoritative Role:** Defines Forge SQL table DDL, indexes, Forge KVS key conventions, migration policy, quota management, and retention. See [ADR-001](./decisions/ADR-001-hybrid-persistence-forge-sql-kvs.md).

## 1. Storage Engine Allocation

| Store | Responsibility | Verified Forge Limits (Dec 2026) |
| :--- | :--- | :--- |
| **Forge SQL** (`@forge/sql`) | Durable relational domain store (11 tables) | 128 MiB dev / 256 MiB staging / 1 GiB prod; max 200 tables; 150 DML RPS; 25 DDL RPM; 16 MiB/query; 62.5s/min cumulative budget; SELECT 5s / DML 10s; **no FK constraints**; single statement per call |
| **Forge KVS** (`@forge/kvs`) | Execution leases, idempotency keys, event dedupe cache, sync watermarks, tenant config | 240 KiB/value; 500-char key; 1,000 RPS; 4,000 reads/writes per min (10 KB rounding); 25 ops/transaction |

## 2. Forge SQL Relational Schema (11 Core Tables)

All tables include `cloud_id VARCHAR(128) NOT NULL` for defense-in-depth alongside Forge's native per-installation database isolation. Timestamps are ISO-8601 UTC strings (`CHAR(27)`) or `BIGINT` epoch ms for clean portable indexing in TiDB/MySQL.

```sql
-- 1. Organizational Graph Nodes
CREATE TABLE IF NOT EXISTS graph_nodes (
  id VARCHAR(191) PRIMARY KEY,
  cloud_id VARCHAR(128) NOT NULL,
  node_type VARCHAR(32) NOT NULL,
  external_key VARCHAR(128) NOT NULL,
  title VARCHAR(512) NOT NULL,
  project_key VARCHAR(64),
  status_name VARCHAR(128),
  status_category VARCHAR(32),
  issue_type VARCHAR(64),
  priority VARCHAR(32),
  assignee_account_id VARCHAR(128),
  security_level_id VARCHAR(64),
  labels_json JSON NOT NULL,
  metadata_json JSON NOT NULL,
  provenance_source VARCHAR(32) NOT NULL,
  provenance_status VARCHAR(32) NOT NULL,
  source_version VARCHAR(128),
  fetched_at VARCHAR(32) NOT NULL,
  updated_at VARCHAR(32) NOT NULL,
  INDEX idx_nodes_key (cloud_id, external_key),
  INDEX idx_nodes_project (cloud_id, project_key, node_type),
  INDEX idx_nodes_status (cloud_id, status_category)
);

-- 2. Organizational Graph Directed Edges (with Reverse Dependency Index)
CREATE TABLE IF NOT EXISTS graph_edges (
  id VARCHAR(191) PRIMARY KEY,
  cloud_id VARCHAR(128) NOT NULL,
  source_id VARCHAR(191) NOT NULL,
  target_id VARCHAR(191) NOT NULL,
  edge_type VARCHAR(32) NOT NULL,
  metadata_json JSON NOT NULL,
  provenance_source VARCHAR(32) NOT NULL,
  provenance_status VARCHAR(32) NOT NULL,
  fetched_at VARCHAR(32) NOT NULL,
  updated_at VARCHAR(32) NOT NULL,
  INDEX idx_edges_forward (cloud_id, source_id, edge_type),
  INDEX idx_edges_reverse (cloud_id, target_id, edge_type)
);

-- 3. Policies (Active Metadata Pointer)
CREATE TABLE IF NOT EXISTS policies (
  id VARCHAR(128) PRIMARY KEY,
  cloud_id VARCHAR(128) NOT NULL,
  slug VARCHAR(128) NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  enforcement VARCHAR(16) NOT NULL,
  lifecycle_status VARCHAR(16) NOT NULL,
  current_version INT NOT NULL,
  confluence_page_id VARCHAR(64),
  confluence_page_version INT,
  origin VARCHAR(32) NOT NULL,
  created_by VARCHAR(128) NOT NULL,
  updated_at VARCHAR(32) NOT NULL,
  UNIQUE INDEX idx_policies_slug (cloud_id, slug),
  INDEX idx_policies_lifecycle (cloud_id, lifecycle_status)
);

-- 4. Immutable Policy Versions (AST + Scope)
CREATE TABLE IF NOT EXISTS policy_versions (
  id VARCHAR(191) PRIMARY KEY,
  cloud_id VARCHAR(128) NOT NULL,
  policy_id VARCHAR(128) NOT NULL,
  version INT NOT NULL,
  lifecycle_status VARCHAR(16) NOT NULL,
  scope_json JSON NOT NULL,
  ast_json JSON NOT NULL,
  on_failure VARCHAR(16) NOT NULL,
  on_unknown VARCHAR(16) NOT NULL,
  required_roles_json JSON NOT NULL,
  require_independent_approval TINYINT(1) NOT NULL DEFAULT 1,
  approval_ttl_hours INT NOT NULL DEFAULT 24,
  policy_hash CHAR(64) NOT NULL,
  created_by VARCHAR(128) NOT NULL,
  approved_by VARCHAR(128),
  created_at VARCHAR(32) NOT NULL,
  UNIQUE INDEX idx_polver_num (cloud_id, policy_id, version)
);

-- 5. Counterfactual Simulations (Butterfly Snapshots)
CREATE TABLE IF NOT EXISTS simulations (
  id VARCHAR(128) PRIMARY KEY,
  cloud_id VARCHAR(128) NOT NULL,
  correlation_id VARCHAR(128) NOT NULL,
  requester_account_id VARCHAR(128) NOT NULL,
  actor_type VARCHAR(24) NOT NULL,
  action_type VARCHAR(48) NOT NULL,
  target_node_id VARCHAR(191) NOT NULL,
  parameters_json JSON NOT NULL,
  verdict VARCHAR(16) NOT NULL,
  evidence_fingerprint CHAR(64) NOT NULL,
  impact_json JSON NOT NULL,
  policy_results_json JSON NOT NULL,
  remediation_json JSON NOT NULL,
  created_at VARCHAR(32) NOT NULL,
  INDEX idx_sim_target (cloud_id, target_node_id, created_at)
);

-- 6. Governed Action Requests
CREATE TABLE IF NOT EXISTS action_requests (
  id VARCHAR(128) PRIMARY KEY,
  cloud_id VARCHAR(128) NOT NULL,
  correlation_id VARCHAR(128) NOT NULL,
  idempotency_key VARCHAR(191),
  requester_account_id VARCHAR(128) NOT NULL,
  actor_type VARCHAR(24) NOT NULL,
  agent_id VARCHAR(128),
  action_type VARCHAR(48) NOT NULL,
  target_node_id VARCHAR(191) NOT NULL,
  target_external_key VARCHAR(128) NOT NULL,
  parameters_json JSON NOT NULL,
  verdict VARCHAR(16) NOT NULL,
  status VARCHAR(24) NOT NULL,
  action_fingerprint CHAR(64) NOT NULL,
  evidence_fingerprint CHAR(64) NOT NULL,
  simulation_id VARCHAR(128) NOT NULL,
  expires_at VARCHAR(32) NOT NULL,
  executed_at VARCHAR(32),
  execution_result_json JSON,
  created_at VARCHAR(32) NOT NULL,
  updated_at VARCHAR(32) NOT NULL,
  INDEX idx_actreq_status (cloud_id, status, updated_at),
  INDEX idx_actreq_target (cloud_id, target_node_id, status),
  UNIQUE INDEX idx_actreq_idem (cloud_id, idempotency_key)
);

-- 7. Cryptographically Bound Approvals
CREATE TABLE IF NOT EXISTS approvals (
  id VARCHAR(128) PRIMARY KEY,
  cloud_id VARCHAR(128) NOT NULL,
  action_request_id VARCHAR(128) NOT NULL,
  stage_index INT NOT NULL DEFAULT 0,
  required_role VARCHAR(48) NOT NULL,
  approver_account_id VARCHAR(128),
  decision VARCHAR(24) NOT NULL,
  rationale TEXT,
  action_fingerprint CHAR(64) NOT NULL,
  evidence_fingerprint CHAR(64) NOT NULL,
  decided_at VARCHAR(32),
  invalidated_at VARCHAR(32),
  invalidation_reason TEXT,
  created_at VARCHAR(32) NOT NULL,
  INDEX idx_appr_req (cloud_id, action_request_id),
  INDEX idx_appr_decision (cloud_id, decision)
);

-- 8. Approval-to-Evidence Reverse Dependency Index (Fast Radar Invalidation!)
CREATE TABLE IF NOT EXISTS approval_evidence_refs (
  id VARCHAR(191) PRIMARY KEY,
  cloud_id VARCHAR(128) NOT NULL,
  approval_id VARCHAR(128) NOT NULL,
  action_request_id VARCHAR(128) NOT NULL,
  referenced_node_id VARCHAR(191) NOT NULL,
  referenced_status_snapshot VARCHAR(128),
  INDEX idx_ref_node (cloud_id, referenced_node_id),
  INDEX idx_ref_appr (cloud_id, approval_id)
);

-- 9. Integrity Radar Deduplicated Findings
CREATE TABLE IF NOT EXISTS integrity_findings (
  id VARCHAR(128) PRIMARY KEY,
  cloud_id VARCHAR(128) NOT NULL,
  dedupe_key VARCHAR(255) NOT NULL,
  finding_type VARCHAR(32) NOT NULL,
  severity VARCHAR(16) NOT NULL,
  status VARCHAR(24) NOT NULL,
  target_node_id VARCHAR(191) NOT NULL,
  related_approval_id VARCHAR(128),
  related_policy_id VARCHAR(128),
  trigger_event_id VARCHAR(128),
  summary VARCHAR(512) NOT NULL,
  details_json JSON NOT NULL,
  owner_account_id VARCHAR(128),
  first_detected_at VARCHAR(32) NOT NULL,
  last_seen_at VARCHAR(32) NOT NULL,
  resolved_at VARCHAR(32),
  UNIQUE INDEX idx_find_dedupe (cloud_id, dedupe_key),
  INDEX idx_find_status (cloud_id, status, severity)
);

-- 10. Append-Only Hash-Chained Evidence Ledger
CREATE TABLE IF NOT EXISTS evidence_ledger (
  seq BIGINT AUTO_INCREMENT PRIMARY KEY,
  id VARCHAR(128) NOT NULL,
  cloud_id VARCHAR(128) NOT NULL,
  correlation_id VARCHAR(128) NOT NULL,
  event_type VARCHAR(48) NOT NULL,
  actor_account_id VARCHAR(128) NOT NULL,
  actor_type VARCHAR(24) NOT NULL,
  agent_id VARCHAR(128),
  target_external_key VARCHAR(128),
  action_request_id VARCHAR(128),
  verdict VARCHAR(16),
  action_fingerprint CHAR(64),
  evidence_fingerprint CHAR(64),
  policy_versions_json JSON NOT NULL,
  payload_json JSON NOT NULL,
  prev_hash CHAR(64) NOT NULL,
  entry_hash CHAR(64) NOT NULL,
  created_at VARCHAR(32) NOT NULL,
  UNIQUE INDEX idx_ledger_id (cloud_id, id),
  INDEX idx_ledger_corr (cloud_id, correlation_id),
  INDEX idx_ledger_target (cloud_id, target_external_key, seq),
  INDEX idx_ledger_time (cloud_id, created_at)
);

-- 11. Governance Role Assignments
CREATE TABLE IF NOT EXISTS role_assignments (
  id VARCHAR(128) PRIMARY KEY,
  cloud_id VARCHAR(128) NOT NULL,
  account_id VARCHAR(128) NOT NULL,
  role VARCHAR(48) NOT NULL,
  project_scope_json JSON NOT NULL,
  assigned_by VARCHAR(128) NOT NULL,
  assigned_at VARCHAR(32) NOT NULL,
  UNIQUE INDEX idx_role_assign (cloud_id, account_id, role)
);
```

## 3. Forge KVS Key Schema

All keys stay strictly `< 200` chars and values `< 8 KiB` (1 billing/quota block):

| Key Pattern | Value Shape | Purpose |
| :--- | :--- | :--- |
| `lock:exec:<targetNodeId>` | `{ holderCorrelationId, acquiredAt, expiresAt }` | Short-TTL (30s) advisory mutex preventing concurrent execution of same target |
| `idem:act:<sha256(key)>` | `{ actionRequestId, status, recordedAt }` | Fast O(1) idempotency replay guard |
| `evt:seen:<eventId>` | `{ processedAt, eventType }` | At-least-once product trigger deduplication |
| `sync:watermark:<projectKey>` | `{ lastSyncedAt, issueCount, cursor? }` | Incremental sync tracking |
| `cfg:tenant` | `{ governedProjects, retentionDays, demoMode, radarSchedule }` | Cached installation configuration |

## 4. Quota & Retention Engineering

- **Dev Storage Ceiling (128 MiB):** Typical demo + 500 synced issues + 2,000 ledger entries occupies `< 8 MiB` (< 7% of dev quota).
- **Retention Cleanup:** Configurable retention window (`default: 90 days` for `simulations`, `365 days` for `evidence_ledger`, with export-before-prune support).
- **Query Discipline:** Every SQL query uses indexed columns + `LIMIT` pagination (`<= 100` rows per page) to stay safely under Forge SQL's 5s SELECT timeout and 16 MiB per-query memory cap.
- **KVS Fallback Contingency:** If Forge SQL encounters a dev-site provisioning block on Day 1, `src/adapters/storage-kvs/` implements the exact same repository interfaces using sharded KVS keys + Custom Entities (capped to demo project scale, ~200 nodes).
