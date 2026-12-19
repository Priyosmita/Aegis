// Canonical AEGIS Domain Contracts — Shared between Backend (Dev 1) & Frontend (Dev 2)
// Authoritative reference: docs/08-domain-model.md & docs/20-api-contracts.md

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
  sourceId: string;
  sourceVersion?: string;
  fetchedAt: string;
  status: ProvenanceStatus;
  confidence: number;
}

export type NodeType =
  | 'ORGANIZATION'
  | 'PROJECT'
  | 'WORK_ITEM'
  | 'EPIC'
  | 'RELEASE'
  | 'POLICY'
  | 'POLICY_VERSION'
  | 'TEAM'
  | 'OWNER'
  | 'AGENT'
  | 'APPROVAL'
  | 'EVIDENCE'
  | 'PROPOSED_ACTION';

export type EdgeType =
  | 'DEPENDS_ON'
  | 'BLOCKS'
  | 'GOVERNS'
  | 'REQUIRES_APPROVAL_FROM'
  | 'OWNED_BY'
  | 'BELONGS_TO'
  | 'AFFECTS'
  | 'VERIFIED_BY'
  | 'SUPERSEDES'
  | 'AUTHORIZED_BY';

export type StatusCategory = 'new' | 'indeterminate' | 'done';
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
  | 'EVALUATING'
  | 'BLOCKED'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'STALE'
  | 'EXPIRED'
  | 'REVOKED'
  | 'EXECUTING'
  | 'CONSUMED'
  | 'FAILED';

export type ApprovalDecision = 'PENDING' | 'APPROVED' | 'REJECTED' | 'STALE' | 'REVOKED' | 'EXPIRED' | 'CONSUMED';

export type PolicyLifecycleStatus = 'DRAFT' | 'IN_REVIEW' | 'PUBLISHED' | 'SUPERSEDED' | 'ARCHIVED';
export type FindingSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type FindingStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED' | 'WAIVED';
export type FindingType =
  | 'STALE_APPROVAL'
  | 'POLICY_VIOLATION'
  | 'POLICY_DRIFT'
  | 'BROKEN_DEPENDENCY'
  | 'ROGUE_AGENT_ATTEMPT';

export type GovernanceRole =
  | 'GOVERNANCE_ADMIN'
  | 'SECURITY_REVIEWER'
  | 'QA_APPROVER'
  | 'RELEASE_APPROVER'
  | 'AUDITOR';

export type AegisErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN_ROLE'
  | 'SOD_VIOLATION'
  | 'STALE_APPROVAL'
  | 'STALE_BEFORE_APPROVAL'
  | 'APPROVAL_EXPIRED'
  | 'POLICY_BLOCKED'
  | 'CONCURRENT_EXECUTION_IN_PROGRESS'
  | 'RATE_LIMIT_EXCEEDED'
  | 'AGENT_PAUSED'
  | 'JIRA_API_ERROR'
  | 'CONFLUENCE_API_ERROR'
  | 'STORAGE_ERROR'
  | 'NOT_FOUND';

export type ApiResponse<T> =
  | { ok: true; data: T; correlationId: string; serverTimeIso: string }
  | {
      ok: false;
      error: {
        code: AegisErrorCode;
        message: string;
        details?: Record<string, unknown>;
        retryable: boolean;
      };
      correlationId: string;
      serverTimeIso: string;
    };

export interface GraphNode {
  id: string;
  cloudId: string;
  nodeType: NodeType;
  externalKey: string;
  title: string;
  projectKey?: string;
  statusName?: string;
  statusCategory?: StatusCategory;
  issueType?: string;
  priority?: string;
  assigneeAccountId?: string;
  assigneeDisplayName?: string;
  labels: string[];
  metadata: Record<string, unknown>;
  provenance: Provenance;
  updatedAt: string;
}

export interface GraphEdge {
  id: string;
  cloudId: string;
  sourceId: string;
  targetId: string;
  edgeType: EdgeType;
  metadata: Record<string, unknown>;
  provenance: Provenance;
  updatedAt: string;
}

export interface SubgraphView {
  rootId: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  cycles: string[][];
  truncated: boolean;
  redactedCount: number;
  staleCount: number;
}

export interface LinkedNodePredicate {
  statusCategoryIn?: StatusCategory[];
  statusNameIn?: string[];
  requiredLabels?: string[];
}

export type PolicyExpr =
  | { op: 'AND'; children: PolicyExpr[] }
  | { op: 'OR'; children: PolicyExpr[] }
  | { op: 'NOT'; child: PolicyExpr }
  | { op: 'FIELD_EQUALS'; target: 'SELF'; field: string; value: string | number | boolean }
  | { op: 'FIELD_IN'; target: 'SELF'; field: string; values: Array<string | number> }
  | { op: 'HAS_LABEL'; target: 'SELF'; label: string }
  | {
      op: 'ALL_LINKED_MATCH';
      edgeTypes: EdgeType[];
      direction: 'OUTGOING' | 'INCOMING';
      filterProjectKeys?: string[];
      filterIssueTypes?: string[];
      maxDepth?: number;
      predicate: LinkedNodePredicate;
    }
  | {
      op: 'MIN_LINKED_COUNT';
      edgeTypes: EdgeType[];
      direction: 'OUTGOING' | 'INCOMING';
      filterProjectKeys?: string[];
      minCount: number;
      predicate?: LinkedNodePredicate;
    }
  | { op: 'REQUIRES_INDEPENDENT_APPROVAL'; roles: GovernanceRole[]; minApprovers: number }
  | { op: 'CONFLUENCE_POLICY_CURRENT'; pageId: string; expectedVersion: number }
  | { op: 'EVIDENCE_FRESH_WITHIN'; maxAgeMinutes: number };

export interface PolicyScope {
  projectKeys: string[];
  issueTypes: string[];
  actionTypes: ActionType[];
  targetStatuses: string[];
  labels?: string[];
}

export interface Policy {
  id: string;
  cloudId: string;
  slug: string;
  name: string;
  description: string;
  enforcement: EnforcementLevel;
  onFailure: 'BLOCK' | 'REVIEW';
  onUnknown: 'BLOCK' | 'REVIEW';
  currentVersion: number;
  lifecycleStatus: PolicyLifecycleStatus;
  scope: PolicyScope;
  ast: PolicyExpr;
  requiredApproverRoles: GovernanceRole[];
  requireIndependentApproval: boolean;
  approvalTtlHours: number;
  confluencePageId?: string;
  confluencePageTitle?: string;
  confluencePageVersion?: number;
  confluenceLiveVersion?: number;
  origin: 'MANUAL' | 'TEMPLATE' | 'ROVO_EXTRACTED';
  policyHash: string;
  createdBy: string;
  approvedBy?: string;
  updatedAt: string;
}

export interface PolicyClauseEvaluation {
  clauseSummary: string;
  operator: PolicyExpr['op'];
  value: KleeneValue;
  reason: string;
  affectedNodeKeys: string[];
}

export interface PolicyEvaluationResult {
  policyId: string;
  policySlug: string;
  policyName: string;
  policyVersion: number;
  enforcement: EnforcementLevel;
  value: KleeneValue;
  verdictContribution: GovernanceVerdict;
  clauses: PolicyClauseEvaluation[];
  summary: string;
}

export interface StateDelta {
  nodeId: string;
  externalKey: string;
  field: string;
  beforeValue: string;
  afterValue: string;
}

export interface PropagatedImpact {
  targetNodeId: string;
  targetExternalKey: string;
  hopDistance: number;
  impactKind: 'COMMITMENT_VIOLATED' | 'APPROVAL_INVALIDATED' | 'DOWNSTREAM_BLOCKED' | 'DEADLINE_SLIP';
  severity: FindingSeverity;
  impactPath: Array<{ fromKey: string; edgeType: EdgeType; toKey: string }>;
  explanation: string;
}

export interface EvidenceGap {
  nodeKey: string;
  reason: 'STALE' | 'MISSING' | 'RESTRICTED';
  detail: string;
}

export interface RemediationStep {
  order: number;
  stepType:
    | 'RESOLVE_DEPENDENCY'
    | 'OBTAIN_INDEPENDENT_APPROVAL'
    | 'REFRESH_STALE_EVIDENCE'
    | 'RESOLVE_POLICY_DRIFT'
    | 'REQUEST_ACCESS_OR_ESCALATE'
    | 'ALTERNATIVE_ACTION';
  targetExternalKey?: string;
  description: string;
  responsibleOwners: string[];
  requiredRole?: GovernanceRole;
  blockingPolicyId: string;
  verifiableCondition: string;
  estimatedEffortWeight: number;
}

export interface RemediationPath {
  pathId: string;
  title: string;
  strategy: 'DIRECT_PREREQUISITE_RESOLUTION' | 'SCOPED_RE_APPROVAL' | 'CONTROLLED_EXCEPTION';
  steps: RemediationStep[];
  totalWeight: number;
  satisfiesAllMandatory: boolean;
}

export interface RemediationPlan {
  planId: string;
  canUnblock: boolean;
  paths: RemediationPath[];
  summary: string;
}

export interface SimulationResult {
  simulationId: string;
  targetExternalKey: string;
  actionType: ActionType;
  targetTransitionName: string;
  verdict: GovernanceVerdict;
  riskScore: number;
  evidenceFingerprint: string;
  directEffects: StateDelta[];
  indirectEffects: PropagatedImpact[];
  policyResults: PolicyEvaluationResult[];
  invalidatedApprovalIds: string[];
  affectedOwners: string[];
  missingEvidence: EvidenceGap[];
  cyclesEncountered: string[][];
  remediationPlan: RemediationPlan;
  createdAt: string;
}

export interface ApprovalRecord {
  id: string;
  actionRequestId: string;
  stageIndex: number;
  requiredRole: GovernanceRole;
  approverAccountId?: string;
  approverDisplayName?: string;
  decision: ApprovalDecision;
  rationale?: string;
  actionFingerprint: string;
  evidenceFingerprint: string;
  evidenceDependencyKeys: string[];
  decidedAt?: string;
  invalidatedAt?: string;
  invalidationReason?: string;
  createdAt: string;
}

export interface ActionRequest {
  id: string;
  correlationId: string;
  idempotencyKey?: string;
  requesterAccountId: string;
  requesterDisplayName: string;
  actorType: ActorType;
  agentId?: string;
  actionType: ActionType;
  targetNodeId: string;
  targetExternalKey: string;
  targetTitle: string;
  parameters: {
    transitionName: string;
    rationale: string;
  };
  verdict: GovernanceVerdict;
  status: ActionRequestStatus;
  actionFingerprint: string;
  evidenceFingerprint: string;
  liveEvidenceFingerprint?: string;
  simulation: SimulationResult;
  approvals: ApprovalRecord[];
  expiresAt: string;
  executedAt?: string;
  verifiedJiraStatus?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IntegrityFinding {
  id: string;
  dedupeKey: string;
  findingType: FindingType;
  severity: FindingSeverity;
  status: FindingStatus;
  targetExternalKey: string;
  targetTitle: string;
  relatedApprovalId?: string;
  relatedPolicySlug?: string;
  triggerEventId?: string;
  summary: string;
  details: string;
  ownerDisplayName?: string;
  firstDetectedAt: string;
  lastSeenAt: string;
  resolvedAt?: string;
}

export type LedgerEventType =
  | 'ACTION_REQUESTED'
  | 'SIMULATION_COMPLETED'
  | 'POLICY_EVALUATED'
  | 'APPROVAL_GRANTED'
  | 'APPROVAL_REJECTED'
  | 'APPROVAL_REVOKED'
  | 'APPROVAL_INVALIDATED'
  | 'EXECUTION_BLOCKED'
  | 'EXECUTION_STARTED'
  | 'EXECUTION_VERIFIED'
  | 'EXECUTION_FAILED'
  | 'FINDING_OPENED'
  | 'FINDING_RESOLVED'
  | 'POLICY_CREATED'
  | 'POLICY_PUBLISHED'
  | 'SECURITY_VIOLATION_ATTEMPT';

export interface LedgerEntry {
  seq: number;
  id: string;
  correlationId: string;
  eventType: LedgerEventType;
  actorAccountId: string;
  actorDisplayName: string;
  actorType: ActorType;
  agentId?: string;
  targetExternalKey?: string;
  actionRequestId?: string;
  verdict?: GovernanceVerdict;
  actionFingerprint?: string;
  evidenceFingerprint?: string;
  policyVersions: Array<{ slug: string; version: number }>;
  payload: Record<string, unknown>;
  prevHash: string;
  entryHash: string;
  createdAt: string;
}

export interface ChainVerificationResult {
  valid: boolean;
  checkedCount: number;
  firstBrokenSeq?: number;
  latestHash: string;
  verifiedAt: string;
}

export interface AgentProfile {
  agentId: string;
  displayName: string;
  channel: 'ROVO_NATIVE' | 'ROVO_MCP' | 'SIMULATION_HARNESS';
  status: 'ACTIVE' | 'PAUSED';
  allowedActionTypes: ActionType[];
  maxRequestsPerMinute: number;
  requestsLastHour: number;
  blockedLastHour: number;
  lastActiveAt: string;
}

export interface GovernanceRoleAssignment {
  id: string;
  accountId: string;
  displayName: string;
  role: GovernanceRole;
  projectScope: string[];
  assignedBy: string;
  assignedAt: string;
}

export interface ProjectCoverage {
  projectKey: string;
  projectName: string;
  syncedNodes: number;
  activePolicies: number;
  gatewayTier: GovernanceTier;
  radarTier: GovernanceTier;
  workflowValidatorActive: boolean;
  confluenceLinked: boolean;
  lastSyncedAt: string;
}

export interface BootstrapContext {
  callerAccountId: string;
  callerDisplayName: string;
  callerRoles: GovernanceRole[];
  moduleKey: 'aegis-global-page' | 'aegis-hello-world-panel' | 'aegis-issue-panel';
  issueKey?: string;
  governedProjects: string[];
  demoMode: boolean;
  bridgeMode: 'FORGE_LIVE' | 'LOCAL_SIMULATOR';
  lastSyncedAt: string;
}

export interface OverviewMetrics {
  openCriticalFindings: number;
  openTotalFindings: number;
  pendingApprovals: number;
  staleApprovals: number;
  governedNodes: number;
  publishedPolicies: number;
  blockedExecutions24h: number;
  ledgerChainValid: boolean;
  ledgerCount: number;
  recentLedger: LedgerEntry[];
}
