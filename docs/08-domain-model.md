# 08 — Canonical Domain Model

> **Authoritative Role:** Single source of truth for AEGIS's core entities, value objects, enumerations, provenance semantics, and invariants. All TypeScript types in `src/shared/types/` and Zod schemas in `src/shared/schemas/` derive directly from this document.

## 1. Universal Provenance & Epistemic Model

Every fact in AEGIS carries explicit provenance so neither humans nor agents mistake stale or inferred claims for verified live truth:

```typescript
export type ProvenanceStatus = 'VERIFIED' | 'INFERRED' | 'STALE' | 'MISSING' | 'RESTRICTED';

export type EvidenceSource =
  | 'JIRA_REST_V3'
  | 'CONFLUENCE_REST_V2'
  | 'TEAMWORK_GRAPH'
  | 'AEGIS_INTERNAL'
  | 'ROVO_EXTRACTED_DRAFT'
  | 'DEMO_SYNTHETIC';

export interface Provenance {
  source: EvidenceSource;
  sourceId: string;           // e.g., Jira issue ID, Confluence page ID
  sourceVersion?: string;     // Jira updated timestamp or Confluence integer version
  fetchedAt: string;          // ISO-8601 UTC
  status: ProvenanceStatus;
  confidence: number;         // 1.0 for VERIFIED API reads; < 1.0 for INFERRED
}
```

## 2. Core Enumerations

```typescript
export type NodeType =
  | 'ORGANIZATION' | 'PROJECT' | 'WORK_ITEM' | 'EPIC' | 'RELEASE'
  | 'POLICY' | 'POLICY_VERSION' | 'TEAM' | 'OWNER' | 'AGENT'
  | 'APPROVAL' | 'EVIDENCE' | 'PROPOSED_ACTION';

export type EdgeType =
  | 'DEPENDS_ON' | 'BLOCKS' | 'GOVERNS' | 'REQUIRES_APPROVAL_FROM'
  | 'OWNED_BY' | 'BELONGS_TO' | 'AFFECTS' | 'VERIFIED_BY'
  | 'SUPERSEDES' | 'AUTHORIZED_BY';

export type KleeneValue = 'TRUE' | 'FALSE' | 'UNKNOWN';
export type GovernanceVerdict = 'ALLOW' | 'REVIEW' | 'BLOCK';
export type EnforcementLevel = 'MANDATORY' | 'ADVISORY';
export type ActorType = 'HUMAN' | 'ROVO_AGENT' | 'MCP_AGENT' | 'AUTOMATION' | 'SYSTEM';
export type GovernanceTier = 'PREVENTIVE' | 'DETECTIVE' | 'ADVISORY' | 'UNSUPPORTED';

export type ActionType =
  | 'JIRA_TRANSITION_ISSUE'
  | 'JIRA_APPROVE_RELEASE'
  | 'JIRA_CLOSE_INCIDENT'
  | 'JIRA_UPDATE_DUE_DATE'
  | 'JIRA_CREATE_REMEDIATION_TASK';

export type ActionRequestStatus =
  | 'EVALUATING' | 'BLOCKED' | 'PENDING_APPROVAL' | 'APPROVED'
  | 'REJECTED' | 'STALE' | 'EXPIRED' | 'REVOKED'
  | 'EXECUTING' | 'CONSUMED' | 'FAILED';

export type PolicyLifecycleStatus =
  | 'DRAFT' | 'IN_REVIEW' | 'PUBLISHED' | 'SUPERSEDED' | 'ARCHIVED';

export type FindingSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type FindingStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED' | 'WAIVED';
```

## 3. Core Entities

### A. GraphNode & GraphEdge
- `GraphNode`: `{ id, cloudId, nodeType, externalKey, title, projectKey?, statusName?, statusCategory? ('new'|'indeterminate'|'done'), issueType?, priority?, assigneeAccountId?, labels: string[], metadata: Record<string, unknown>, provenance: Provenance, updatedAt }`
- `GraphEdge`: `{ id, cloudId, sourceId, targetId, edgeType, weight?, metadata, provenance, updatedAt }`
- **Invariant:** No hardcoded Jira status names in core logic unless explicitly configured by a policy; prefer `statusCategory` (`done` vs `new`/`indeterminate`) plus configurable status matching.

### B. Policy & PolicyVersion
- `Policy`: `{ id, cloudId, slug, name, description, enforcement, onFailure, onUnknown, currentVersion, lifecycleStatus, scope: PolicyScope, ast: PolicyExpr, requiredApproverRoles: string[], requireIndependentApproval: boolean, approvalTtlHours: number, confluencePageId?, confluencePageVersion?, origin: 'MANUAL' | 'TEMPLATE' | 'ROVO_EXTRACTED', createdBy, approvedBy?, updatedAt }`
- **Invariant:** `onUnknown` MUST ONLY be `'BLOCK' | 'REVIEW'`, NEVER `'ALLOW'`.

### C. ActionRequest & ApprovalRecord
- `ActionRequest`: `{ id, cloudId, correlationId, idempotencyKey?, requesterAccountId, actorType, agentId?, actionType, targetNodeId, targetExternalKey, parameters, verdict, status, actionFingerprint, evidenceFingerprint, simulationId, policyEvalSummary, expiresAt, createdAt, updatedAt }`
- `ApprovalRecord`: `{ id, cloudId, actionRequestId, stageIndex, requiredRole, approverAccountId?, decision: 'PENDING' | 'APPROVED' | 'REJECTED' | 'STALE' | 'REVOKED' | 'EXPIRED', rationale?, actionFingerprint, evidenceFingerprint, evidenceDependencyIds: string[], decidedAt?, invalidatedAt?, invalidationReason? }`
- **Invariant (SoD):** If `requireIndependentApproval === true`, `approverAccountId !== actionRequest.requesterAccountId`.
- **Invariant (Binding):** Execution is permitted ONLY when `approval.decision === 'APPROVED'`, `now < actionRequest.expiresAt`, `liveActionFP === approval.actionFingerprint`, and `liveEvidenceFP === approval.evidenceFingerprint`.

### D. IntegrityFinding
- `IntegrityFinding`: `{ id, cloudId, dedupeKey, findingType ('STALE_APPROVAL' | 'POLICY_VIOLATION' | 'POLICY_DRIFT' | 'BROKEN_DEPENDENCY' | 'ROGUE_AGENT_ATTEMPT'), severity, status, targetNodeId, relatedApprovalId?, relatedPolicyId?, triggerEventId?, summary, details, ownerAccountId?, firstDetectedAt, lastSeenAt, resolvedAt? }`
- **Invariant:** Deduplicated on `(cloudId, dedupeKey)` so repeated at-least-once Jira events update `lastSeenAt` rather than spamming duplicate findings.

### E. LedgerEntry
- `LedgerEntry`: `{ seq, id, cloudId, correlationId, eventType, actorAccountId, actorType, agentId?, targetExternalKey?, actionRequestId?, verdict?, actionFingerprint?, evidenceFingerprint?, policyVersionsJson, payloadJson, prevHash, entryHash, createdAt }`
- **Invariant:** Append-only; `entryHash === sha256(prevHash + '|' + canonicalJson(immutableFields))`.

### F. GovernanceRoleAssignment
- `GovernanceRoleAssignment`: `{ id, cloudId, accountId, role ('GOVERNANCE_ADMIN' | 'SECURITY_REVIEWER' | 'QA_APPROVER' | 'RELEASE_APPROVER' | 'AUDITOR'), projectScope?: string[], assignedBy, assignedAt }`
- **Invariant:** At least one `GOVERNANCE_ADMIN` exists per installation (bootstrapped from the installing admin or Jira `ADMINISTER` permission check via `/rest/api/3/mypermissions`).
