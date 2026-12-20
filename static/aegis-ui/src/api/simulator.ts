// Stateful MeridianPay Local Simulator for Local Preview & Pre-Backend Development
// Mirrors docs/20-api-contracts.md & docs/28-demo-scenario.md 1-to-1.
// Automatically bypassed when running inside Jira Cloud with live Forge resolvers.

import type {
  ActionRequest,
  ActionType,
  AgentProfile,
  ApprovalRecord,
  BootstrapContext,
  ChainVerificationResult,
  GovernanceRole,
  GovernanceRoleAssignment,
  GraphEdge,
  GraphNode,
  IntegrityFinding,
  KleeneValue,
  LedgerEntry,
  LedgerEventType,
  OverviewMetrics,
  Policy,
  PolicyEvaluationResult,
  ProjectCoverage,
  PropagatedImpact,
  RemediationPlan,
  RemediationStep,
  SimulationResult,
  StatusCategory,
  SubgraphView,
} from '@shared/types';

function pseudoSha256(input: string): string {
  // Deterministic 64-hex hash for local browser simulator (backend uses node:crypto SHA-256)
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const partA = (h1 >>> 0).toString(16).padStart(8, '0');
  const partB = (h2 >>> 0).toString(16).padStart(8, '0');
  const partC = ((h1 ^ h2) >>> 0).toString(16).padStart(8, '0');
  const partD = ((h1 + h2) >>> 0).toString(16).padStart(8, '0');
  return `${partA}${partB}${partC}${partD}${partB}${partA}${partD}${partC}`;
}

const CLOUD_ID = 'meridianpay-dev-cloud';
const GENESIS_HASH = '0'.repeat(64);

export interface SimulatorState {
  activePersona: {
    accountId: string;
    displayName: string;
    roles: GovernanceRole[];
  };
  nodes: GraphNode[];
  edges: GraphEdge[];
  policies: Policy[];
  actionRequests: ActionRequest[];
  findings: IntegrityFinding[];
  ledger: LedgerEntry[];
  agents: AgentProfile[];
  roleAssignments: GovernanceRoleAssignment[];
  coverage: ProjectCoverage[];
  lastSyncedAt: string;
}

function nowIso(): string {
  return new Date().toISOString();
}

function createInitialState(): SimulatorState {
  const ts = nowIso();
  const nodes: GraphNode[] = [
    {
      id: 'node-rel-101',
      cloudId: CLOUD_ID,
      nodeType: 'RELEASE',
      externalKey: 'REL-101',
      title: 'Release v4.8.0: Instant Settlement Engine',
      projectKey: 'REL',
      statusName: 'Ready for Approval',
      statusCategory: 'indeterminate',
      issueType: 'Release',
      priority: 'Highest',
      assigneeAccountId: 'acc-dev1-rel',
      assigneeDisplayName: 'Aarav Mehta (Release Eng)',
      labels: ['production', 'tier-1-payments', 'pci-scope'],
      metadata: { fixVersion: '4.8.0' },
      provenance: { source: 'DEMO_SYNTHETIC', sourceId: '10001', sourceVersion: 'v12', fetchedAt: ts, status: 'VERIFIED', confidence: 1 },
      updatedAt: ts,
    },
    {
      id: 'node-pay-204',
      cloudId: CLOUD_ID,
      nodeType: 'WORK_ITEM',
      externalKey: 'PAY-204',
      title: 'Settlement Idempotency Ledger API',
      projectKey: 'PAY',
      statusName: 'Done',
      statusCategory: 'done',
      issueType: 'Story',
      priority: 'High',
      assigneeAccountId: 'acc-eng-pay',
      assigneeDisplayName: 'Maya Lin (Payments Lead)',
      labels: ['settlement', 'core-ledger'],
      metadata: {},
      provenance: { source: 'DEMO_SYNTHETIC', sourceId: '10002', sourceVersion: 'v8', fetchedAt: ts, status: 'VERIFIED', confidence: 1 },
      updatedAt: ts,
    },
    {
      id: 'node-infra-09',
      cloudId: CLOUD_ID,
      nodeType: 'WORK_ITEM',
      externalKey: 'INFRA-09',
      title: 'Multi-Region KMS Key Rotation & HSM Failover',
      projectKey: 'INFRA',
      statusName: 'Done',
      statusCategory: 'done',
      issueType: 'Task',
      priority: 'High',
      assigneeAccountId: 'acc-infra',
      assigneeDisplayName: 'Devon Brooks (SRE)',
      labels: ['kms', 'production'],
      metadata: {},
      provenance: { source: 'DEMO_SYNTHETIC', sourceId: '10003', sourceVersion: 'v5', fetchedAt: ts, status: 'VERIFIED', confidence: 1 },
      updatedAt: ts,
    },
    {
      id: 'node-sec-42',
      cloudId: CLOUD_ID,
      nodeType: 'WORK_ITEM',
      externalKey: 'SEC-42',
      title: 'PCI-DSS Tokenization Penetration Review',
      projectKey: 'SEC',
      statusName: 'Done',
      statusCategory: 'done',
      issueType: 'Security Review',
      priority: 'Highest',
      assigneeAccountId: 'acc-dev2-sec',
      assigneeDisplayName: 'Priya Nair (Security Lead)',
      labels: ['pci-dss', 'mandatory-gate'],
      metadata: {},
      provenance: { source: 'DEMO_SYNTHETIC', sourceId: '10004', sourceVersion: 'v9', fetchedAt: ts, status: 'VERIFIED', confidence: 1 },
      updatedAt: ts,
    },
    {
      id: 'node-qa-18',
      cloudId: CLOUD_ID,
      nodeType: 'WORK_ITEM',
      externalKey: 'QA-18',
      title: 'Payment Settlement Chaos & Regression Suite',
      projectKey: 'QA',
      statusName: 'Done',
      statusCategory: 'done',
      issueType: 'QA Gate',
      priority: 'High',
      assigneeAccountId: 'acc-qa',
      assigneeDisplayName: 'Elena Rostova (QA Lead)',
      labels: ['regression', 'mandatory-gate'],
      metadata: {},
      provenance: { source: 'DEMO_SYNTHETIC', sourceId: '10005', sourceVersion: 'v6', fetchedAt: ts, status: 'VERIFIED', confidence: 1 },
      updatedAt: ts,
    },
    {
      id: 'node-inc-77',
      cloudId: CLOUD_ID,
      nodeType: 'WORK_ITEM',
      externalKey: 'INC-77',
      title: 'P1 Incident: Webhook Signature Replay Anomaly',
      projectKey: 'SEC',
      statusName: 'In Progress',
      statusCategory: 'indeterminate',
      issueType: 'Incident',
      priority: 'Highest',
      assigneeAccountId: 'acc-dev2-sec',
      assigneeDisplayName: 'Priya Nair (Security Lead)',
      labels: ['p1-incident'],
      metadata: {},
      provenance: { source: 'DEMO_SYNTHETIC', sourceId: '10006', sourceVersion: 'v3', fetchedAt: ts, status: 'VERIFIED', confidence: 1 },
      updatedAt: ts,
    },
    {
      id: 'node-sec-restricted',
      cloudId: CLOUD_ID,
      nodeType: 'WORK_ITEM',
      externalKey: 'RESTRICTED',
      title: 'Restricted Dependency',
      projectKey: 'SEC-INTERNAL',
      statusName: 'Unknown',
      statusCategory: undefined,
      issueType: 'Restricted',
      labels: [],
      metadata: { redacted: true },
      provenance: { source: 'AEGIS_INTERNAL', sourceId: 'redacted-9f2a', fetchedAt: ts, status: 'RESTRICTED', confidence: 0 },
      updatedAt: ts,
    },
  ];

  const edges: GraphEdge[] = [
    {
      id: 'edge-1',
      cloudId: CLOUD_ID,
      sourceId: 'node-rel-101',
      targetId: 'node-pay-204',
      edgeType: 'DEPENDS_ON',
      metadata: {},
      provenance: { source: 'DEMO_SYNTHETIC', sourceId: 'link-1', fetchedAt: ts, status: 'VERIFIED', confidence: 1 },
      updatedAt: ts,
    },
    {
      id: 'edge-2',
      cloudId: CLOUD_ID,
      sourceId: 'node-pay-204',
      targetId: 'node-infra-09',
      edgeType: 'DEPENDS_ON',
      metadata: {},
      provenance: { source: 'DEMO_SYNTHETIC', sourceId: 'link-2', fetchedAt: ts, status: 'VERIFIED', confidence: 1 },
      updatedAt: ts,
    },
    {
      id: 'edge-3',
      cloudId: CLOUD_ID,
      sourceId: 'node-sec-42',
      targetId: 'node-pay-204',
      edgeType: 'BLOCKS',
      metadata: {},
      provenance: { source: 'DEMO_SYNTHETIC', sourceId: 'link-3', fetchedAt: ts, status: 'VERIFIED', confidence: 1 },
      updatedAt: ts,
    },
    {
      id: 'edge-4',
      cloudId: CLOUD_ID,
      sourceId: 'node-sec-42',
      targetId: 'node-rel-101',
      edgeType: 'BLOCKS',
      metadata: {},
      provenance: { source: 'DEMO_SYNTHETIC', sourceId: 'link-4', fetchedAt: ts, status: 'VERIFIED', confidence: 1 },
      updatedAt: ts,
    },
    {
      id: 'edge-5',
      cloudId: CLOUD_ID,
      sourceId: 'node-qa-18',
      targetId: 'node-rel-101',
      edgeType: 'BLOCKS',
      metadata: {},
      provenance: { source: 'DEMO_SYNTHETIC', sourceId: 'link-5', fetchedAt: ts, status: 'VERIFIED', confidence: 1 },
      updatedAt: ts,
    },
    {
      id: 'edge-6',
      cloudId: CLOUD_ID,
      sourceId: 'node-sec-restricted',
      targetId: 'node-inc-77',
      edgeType: 'BLOCKS',
      metadata: {},
      provenance: { source: 'AEGIS_INTERNAL', sourceId: 'link-6', fetchedAt: ts, status: 'RESTRICTED', confidence: 0 },
      updatedAt: ts,
    },
  ];

  const policies: Policy[] = [
    {
      id: 'pol-sec-001',
      cloudId: CLOUD_ID,
      slug: 'POL-SEC-001',
      name: 'Production Release Security Gate',
      description: 'All blocking Security (SEC) dependencies linked to a production release must be completed (statusCategory == done). Fail-closed on unknown/stale evidence.',
      enforcement: 'MANDATORY',
      onFailure: 'BLOCK',
      onUnknown: 'BLOCK',
      currentVersion: 3,
      lifecycleStatus: 'PUBLISHED',
      scope: { projectKeys: ['REL'], issueTypes: ['Release'], actionTypes: ['JIRA_TRANSITION_ISSUE', 'JIRA_APPROVE_RELEASE'], targetStatuses: ['Approved', 'Released'] },
      ast: {
        op: 'ALL_LINKED_MATCH',
        edgeTypes: ['BLOCKS', 'DEPENDS_ON'],
        direction: 'INCOMING',
        filterProjectKeys: ['SEC'],
        maxDepth: 3,
        predicate: { statusCategoryIn: ['done'] },
      },
      requiredApproverRoles: [],
      requireIndependentApproval: false,
      approvalTtlHours: 24,
      confluencePageId: 'conf-gov-401',
      confluencePageTitle: 'MeridianPay Production Release Governance Policy (v3)',
      confluencePageVersion: 3,
      confluenceLiveVersion: 3,
      origin: 'TEMPLATE',
      policyHash: pseudoSha256('POL-SEC-001:v3'),
      createdBy: 'Priya Nair (Security Lead)',
      approvedBy: 'Priya Nair (Security Lead)',
      updatedAt: ts,
    },
    {
      id: 'pol-qa-001',
      cloudId: CLOUD_ID,
      slug: 'POL-QA-001',
      name: 'Mandatory QA Regression & Chaos Gate',
      description: 'All blocking QA verification issues must be completed before release approval.',
      enforcement: 'MANDATORY',
      onFailure: 'BLOCK',
      onUnknown: 'BLOCK',
      currentVersion: 2,
      lifecycleStatus: 'PUBLISHED',
      scope: { projectKeys: ['REL'], issueTypes: ['Release'], actionTypes: ['JIRA_TRANSITION_ISSUE', 'JIRA_APPROVE_RELEASE'], targetStatuses: ['Approved', 'Released'] },
      ast: {
        op: 'ALL_LINKED_MATCH',
        edgeTypes: ['BLOCKS'],
        direction: 'INCOMING',
        filterProjectKeys: ['QA'],
        maxDepth: 2,
        predicate: { statusCategoryIn: ['done'] },
      },
      requiredApproverRoles: [],
      requireIndependentApproval: false,
      approvalTtlHours: 24,
      confluencePageId: 'conf-gov-401',
      confluencePageTitle: 'MeridianPay Production Release Governance Policy (v3)',
      confluencePageVersion: 3,
      confluenceLiveVersion: 3,
      origin: 'TEMPLATE',
      policyHash: pseudoSha256('POL-QA-001:v2'),
      createdBy: 'Elena Rostova (QA Lead)',
      approvedBy: 'Priya Nair (Security Lead)',
      updatedAt: ts,
    },
    {
      id: 'pol-sod-001',
      cloudId: CLOUD_ID,
      slug: 'POL-SOD-001',
      name: 'Independent Security Reviewer Separation of Duties',
      description: 'Production release approval requires an independent SECURITY_REVIEWER who is not the action requester. Autonomous agents can never self-approve.',
      enforcement: 'MANDATORY',
      onFailure: 'REVIEW',
      onUnknown: 'BLOCK',
      currentVersion: 1,
      lifecycleStatus: 'PUBLISHED',
      scope: { projectKeys: ['REL'], issueTypes: ['Release'], actionTypes: ['JIRA_TRANSITION_ISSUE', 'JIRA_APPROVE_RELEASE'], targetStatuses: ['Approved', 'Released'] },
      ast: {
        op: 'REQUIRES_INDEPENDENT_APPROVAL',
        roles: ['SECURITY_REVIEWER'],
        minApprovers: 1,
      },
      requiredApproverRoles: ['SECURITY_REVIEWER'],
      requireIndependentApproval: true,
      approvalTtlHours: 24,
      origin: 'TEMPLATE',
      policyHash: pseudoSha256('POL-SOD-001:v1'),
      createdBy: 'Priya Nair (Security Lead)',
      approvedBy: 'Priya Nair (Security Lead)',
      updatedAt: ts,
    },
    {
      id: 'pol-inc-001',
      cloudId: CLOUD_ID,
      slug: 'POL-INC-001',
      name: 'Critical Incident Closure Guard',
      description: 'P1 incidents cannot be closed while any linked remediation or restricted security blocker remains unresolved or unknown.',
      enforcement: 'MANDATORY',
      onFailure: 'BLOCK',
      onUnknown: 'BLOCK',
      currentVersion: 1,
      lifecycleStatus: 'PUBLISHED',
      scope: { projectKeys: ['SEC'], issueTypes: ['Incident'], actionTypes: ['JIRA_TRANSITION_ISSUE', 'JIRA_CLOSE_INCIDENT'], targetStatuses: ['Done', 'Closed'] },
      ast: {
        op: 'ALL_LINKED_MATCH',
        edgeTypes: ['BLOCKS'],
        direction: 'INCOMING',
        maxDepth: 2,
        predicate: { statusCategoryIn: ['done'] },
      },
      requiredApproverRoles: ['SECURITY_REVIEWER'],
      requireIndependentApproval: true,
      approvalTtlHours: 12,
      origin: 'TEMPLATE',
      policyHash: pseudoSha256('POL-INC-001:v1'),
      createdBy: 'Priya Nair (Security Lead)',
      approvedBy: 'Priya Nair (Security Lead)',
      updatedAt: ts,
    },
    {
      id: 'pol-rovo-draft-001',
      cloudId: CLOUD_ID,
      slug: 'POL-CONF-DRAFT-001',
      name: 'KMS Key Rotation Pre-Release Freshness (Rovo Draft)',
      description: 'Candidate policy extracted from Confluence by Rovo Guardian. Untrusted DRAFT until reviewed and published by a Governance Admin.',
      enforcement: 'ADVISORY',
      onFailure: 'REVIEW',
      onUnknown: 'REVIEW',
      currentVersion: 1,
      lifecycleStatus: 'DRAFT',
      scope: { projectKeys: ['REL', 'INFRA'], issueTypes: ['Release'], actionTypes: ['JIRA_TRANSITION_ISSUE'], targetStatuses: ['Approved'] },
      ast: { op: 'EVIDENCE_FRESH_WITHIN', maxAgeMinutes: 15 },
      requiredApproverRoles: [],
      requireIndependentApproval: false,
      approvalTtlHours: 24,
      confluencePageId: 'conf-gov-401',
      confluencePageTitle: 'MeridianPay Production Release Governance Policy (v3)',
      confluencePageVersion: 3,
      confluenceLiveVersion: 3,
      origin: 'ROVO_EXTRACTED',
      policyHash: pseudoSha256('POL-CONF-DRAFT-001:v1'),
      createdBy: 'AEGIS Guardian (Rovo Draft)',
      updatedAt: ts,
    },
  ];

  const agents: AgentProfile[] = [
    {
      agentId: 'rovo-aegis-guardian',
      displayName: 'AEGIS Guardian (Native Rovo Agent)',
      channel: 'ROVO_NATIVE',
      status: 'ACTIVE',
      allowedActionTypes: ['JIRA_TRANSITION_ISSUE', 'JIRA_APPROVE_RELEASE', 'JIRA_CREATE_REMEDIATION_TASK'],
      maxRequestsPerMinute: 10,
      requestsLastHour: 4,
      blockedLastHour: 0,
      lastActiveAt: ts,
    },
    {
      agentId: 'mcp-meridian-release-bot',
      displayName: 'MeridianReleaseBot (Rovo MCP Client)',
      channel: 'ROVO_MCP',
      status: 'ACTIVE',
      allowedActionTypes: ['JIRA_TRANSITION_ISSUE', 'JIRA_APPROVE_RELEASE', 'JIRA_CLOSE_INCIDENT'],
      maxRequestsPerMinute: 10,
      requestsLastHour: 6,
      blockedLastHour: 1,
      lastActiveAt: ts,
    },
  ];

  const roleAssignments: GovernanceRoleAssignment[] = [
    {
      id: 'role-1',
      accountId: 'acc-dev1-rel',
      displayName: 'Aarav Mehta (Release Eng)',
      role: 'RELEASE_APPROVER',
      projectScope: ['REL', 'PAY'],
      assignedBy: 'Priya Nair (Security Lead)',
      assignedAt: ts,
    },
    {
      id: 'role-2',
      accountId: 'acc-dev2-sec',
      displayName: 'Priya Nair (Security Lead)',
      role: 'SECURITY_REVIEWER',
      projectScope: ['REL', 'SEC', 'PAY', 'INFRA'],
      assignedBy: 'System Bootstrap',
      assignedAt: ts,
    },
    {
      id: 'role-3',
      accountId: 'acc-dev2-sec',
      displayName: 'Priya Nair (Security Lead)',
      role: 'GOVERNANCE_ADMIN',
      projectScope: ['*'],
      assignedBy: 'System Bootstrap',
      assignedAt: ts,
    },
    {
      id: 'role-4',
      accountId: 'acc-qa',
      displayName: 'Elena Rostova (QA Lead)',
      role: 'QA_APPROVER',
      projectScope: ['REL', 'QA'],
      assignedBy: 'Priya Nair (Security Lead)',
      assignedAt: ts,
    },
  ];

  const coverage: ProjectCoverage[] = [
    { projectKey: 'REL', projectName: 'Release Management', syncedNodes: 1, activePolicies: 3, gatewayTier: 'PREVENTIVE', radarTier: 'DETECTIVE', workflowValidatorActive: true, confluenceLinked: true, lastSyncedAt: ts },
    { projectKey: 'PAY', projectName: 'Payment Service', syncedNodes: 1, activePolicies: 1, gatewayTier: 'PREVENTIVE', radarTier: 'DETECTIVE', workflowValidatorActive: false, confluenceLinked: true, lastSyncedAt: ts },
    { projectKey: 'SEC', projectName: 'Security Engineering', syncedNodes: 2, activePolicies: 2, gatewayTier: 'PREVENTIVE', radarTier: 'DETECTIVE', workflowValidatorActive: false, confluenceLinked: true, lastSyncedAt: ts },
    { projectKey: 'QA', projectName: 'Quality Assurance', syncedNodes: 1, activePolicies: 1, gatewayTier: 'ADVISORY', radarTier: 'DETECTIVE', workflowValidatorActive: false, confluenceLinked: false, lastSyncedAt: ts },
    { projectKey: 'INFRA', projectName: 'Cloud Infrastructure', syncedNodes: 1, activePolicies: 0, gatewayTier: 'ADVISORY', radarTier: 'DETECTIVE', workflowValidatorActive: false, confluenceLinked: false, lastSyncedAt: ts },
  ];

  const state: SimulatorState = {
    activePersona: {
      accountId: 'acc-dev2-sec',
      displayName: 'Priya Nair (Security Lead)',
      roles: ['GOVERNANCE_ADMIN', 'SECURITY_REVIEWER', 'AUDITOR'],
    },
    nodes,
    edges,
    policies,
    actionRequests: [],
    findings: [],
    ledger: [],
    agents,
    roleAssignments,
    coverage,
    lastSyncedAt: ts,
  };

  appendLedger(state, {
    correlationId: 'corr-bootstrap-001',
    eventType: 'POLICY_PUBLISHED',
    actorAccountId: 'acc-dev2-sec',
    actorDisplayName: 'Priya Nair (Security Lead)',
    actorType: 'HUMAN',
    targetExternalKey: 'REL-101',
    payload: { summary: 'Seeded MeridianPay governance baseline (POL-SEC-001 v3, POL-QA-001 v2, POL-SOD-001 v1)' },
  });

  return state;
}

function appendLedger(
  state: SimulatorState,
  input: {
    correlationId: string;
    eventType: LedgerEventType;
    actorAccountId: string;
    actorDisplayName: string;
    actorType: LedgerEntry['actorType'];
    agentId?: string;
    targetExternalKey?: string;
    actionRequestId?: string;
    verdict?: LedgerEntry['verdict'];
    actionFingerprint?: string;
    evidenceFingerprint?: string;
    payload: Record<string, unknown>;
  }
): LedgerEntry {
  const prev = state.ledger[state.ledger.length - 1];
  const prevHash = prev ? prev.entryHash : GENESIS_HASH;
  const seq = state.ledger.length + 1;
  const createdAt = nowIso();
  const id = `led-${String(seq).padStart(4, '0')}`;
  const policyVersions = state.policies
    .filter((p) => p.lifecycleStatus === 'PUBLISHED')
    .map((p) => ({ slug: p.slug, version: p.currentVersion }));
  const canonical = JSON.stringify({
    id,
    seq,
    correlationId: input.correlationId,
    eventType: input.eventType,
    actorAccountId: input.actorAccountId,
    targetExternalKey: input.targetExternalKey,
    verdict: input.verdict,
    actionFingerprint: input.actionFingerprint,
    evidenceFingerprint: input.evidenceFingerprint,
    payload: input.payload,
    createdAt,
  });
  const entryHash = pseudoSha256(`${prevHash}|${canonical}`);
  const entry: LedgerEntry = {
    seq,
    id,
    correlationId: input.correlationId,
    eventType: input.eventType,
    actorAccountId: input.actorAccountId,
    actorDisplayName: input.actorDisplayName,
    actorType: input.actorType,
    agentId: input.agentId,
    targetExternalKey: input.targetExternalKey,
    actionRequestId: input.actionRequestId,
    verdict: input.verdict,
    actionFingerprint: input.actionFingerprint,
    evidenceFingerprint: input.evidenceFingerprint,
    policyVersions,
    payload: input.payload,
    prevHash,
    entryHash,
    createdAt,
  };
  state.ledger.push(entry);
  return entry;
}

function computeEvidenceFingerprintForTarget(state: SimulatorState, targetKey: string): string {
  const relevant = state.nodes
    .map((n) => `${n.externalKey}:${n.statusName}:${n.statusCategory}:${n.provenance.status}`)
    .sort()
    .join('|');
  const pols = state.policies
    .filter((p) => p.lifecycleStatus === 'PUBLISHED')
    .map((p) => `${p.slug}:v${p.currentVersion}`)
    .sort()
    .join('|');
  return pseudoSha256(`ev:${targetKey}:${relevant}:${pols}`);
}

function runSimulationInternal(
  state: SimulatorState,
  targetKey: string,
  actionType: ActionType,
  targetTransitionName: string
): SimulationResult {
  const target = state.nodes.find((n) => n.externalKey === targetKey) ?? state.nodes[0];
  const ts = nowIso();
  const evidenceFingerprint = computeEvidenceFingerprintForTarget(state, target.externalKey);

  const sec42 = state.nodes.find((n) => n.externalKey === 'SEC-42');
  const qa18 = state.nodes.find((n) => n.externalKey === 'QA-18');
  const restricted = state.nodes.find((n) => n.externalKey === 'RESTRICTED');

  const policyResults: PolicyEvaluationResult[] = [];
  const indirectEffects: PropagatedImpact[] = [];
  const remediationSteps: RemediationStep[] = [];
  const missingEvidence: SimulationResult['missingEvidence'] = [];
  let mandatoryFail = 0;
  let mandatoryUnknown = 0;
  let requiresReview = false;

  if (target.projectKey === 'REL') {
    const secValue: KleeneValue = !sec42 ? 'UNKNOWN' : sec42.statusCategory === 'done' ? 'TRUE' : 'FALSE';
    if (secValue === 'FALSE') {
      mandatoryFail++;
      indirectEffects.push({
        targetNodeId: sec42!.id,
        targetExternalKey: 'SEC-42',
        hopDistance: 2,
        impactKind: 'COMMITMENT_VIOLATED',
        severity: 'CRITICAL',
        impactPath: [
          { fromKey: 'REL-101', edgeType: 'DEPENDS_ON', toKey: 'PAY-204' },
          { fromKey: 'SEC-42', edgeType: 'BLOCKS', toKey: 'PAY-204' },
        ],
        explanation: `SEC-42 (${sec42!.statusName}) blocks PAY-204 and REL-101 under POL-SEC-001.`,
      });
      remediationSteps.push({
        order: 1,
        stepType: 'RESOLVE_DEPENDENCY',
        targetExternalKey: 'SEC-42',
        description: `Resolve blocking security review SEC-42 (currently "${sec42!.statusName}") to Done.`,
        responsibleOwners: [sec42!.assigneeDisplayName ?? 'Security Lead'],
        blockingPolicyId: 'POL-SEC-001',
        verifiableCondition: 'SEC-42 statusCategory == "done"',
        estimatedEffortWeight: 10,
      });
    }
    policyResults.push({
      policyId: 'pol-sec-001',
      policySlug: 'POL-SEC-001',
      policyName: 'Production Release Security Gate',
      policyVersion: 3,
      enforcement: 'MANDATORY',
      value: secValue,
      verdictContribution: secValue === 'TRUE' ? 'ALLOW' : 'BLOCK',
      clauses: [
        {
          clauseSummary: 'ALL_LINKED_MATCH(SEC, BLOCKS/DEPENDS_ON) => statusCategory == done',
          operator: 'ALL_LINKED_MATCH',
          value: secValue,
          reason: secValue === 'TRUE' ? 'SEC-42 is Done (VERIFIED).' : `SEC-42 is "${sec42?.statusName ?? 'MISSING'}" — mandatory gate failed.`,
          affectedNodeKeys: ['SEC-42'],
        },
      ],
      summary: secValue === 'TRUE' ? 'All blocking Security dependencies satisfied.' : 'Blocked by open Security dependency SEC-42.',
    });

    const qaValue: KleeneValue = !qa18 ? 'UNKNOWN' : qa18.statusCategory === 'done' ? 'TRUE' : 'FALSE';
    if (qaValue === 'FALSE') {
      mandatoryFail++;
      remediationSteps.push({
        order: remediationSteps.length + 1,
        stepType: 'RESOLVE_DEPENDENCY',
        targetExternalKey: 'QA-18',
        description: `Complete QA regression gate QA-18 (currently "${qa18!.statusName}").`,
        responsibleOwners: [qa18!.assigneeDisplayName ?? 'QA Lead'],
        blockingPolicyId: 'POL-QA-001',
        verifiableCondition: 'QA-18 statusCategory == "done"',
        estimatedEffortWeight: 8,
      });
    }
    policyResults.push({
      policyId: 'pol-qa-001',
      policySlug: 'POL-QA-001',
      policyName: 'Mandatory QA Regression & Chaos Gate',
      policyVersion: 2,
      enforcement: 'MANDATORY',
      value: qaValue,
      verdictContribution: qaValue === 'TRUE' ? 'ALLOW' : 'BLOCK',
      clauses: [
        {
          clauseSummary: 'ALL_LINKED_MATCH(QA, BLOCKS) => statusCategory == done',
          operator: 'ALL_LINKED_MATCH',
          value: qaValue,
          reason: qaValue === 'TRUE' ? 'QA-18 is Done (VERIFIED).' : `QA-18 is "${qa18?.statusName}" — QA gate incomplete.`,
          affectedNodeKeys: ['QA-18'],
        },
      ],
      summary: qaValue === 'TRUE' ? 'All QA regression gates satisfied.' : 'Blocked by incomplete QA gate QA-18.',
    });

    requiresReview = true;
    policyResults.push({
      policyId: 'pol-sod-001',
      policySlug: 'POL-SOD-001',
      policyName: 'Independent Security Reviewer Separation of Duties',
      policyVersion: 1,
      enforcement: 'MANDATORY',
      value: 'FALSE',
      verdictContribution: 'REVIEW',
      clauses: [
        {
          clauseSummary: 'REQUIRES_INDEPENDENT_APPROVAL(SECURITY_REVIEWER, min=1)',
          operator: 'REQUIRES_INDEPENDENT_APPROVAL',
          value: 'FALSE',
          reason: 'Requires independent sign-off from SECURITY_REVIEWER bound to current evidenceFingerprint.',
          affectedNodeKeys: [target.externalKey],
        },
      ],
      summary: 'Independent SECURITY_REVIEWER approval required before execution.',
    });

    remediationSteps.push({
      order: remediationSteps.length + 1,
      stepType: 'OBTAIN_INDEPENDENT_APPROVAL',
      targetExternalKey: target.externalKey,
      description: 'Run fresh simulation and obtain independent SECURITY_REVIEWER approval (approver != requester).',
      responsibleOwners: ['Priya Nair (Security Lead)'],
      requiredRole: 'SECURITY_REVIEWER',
      blockingPolicyId: 'POL-SOD-001',
      verifiableCondition: 'Valid APPROVED record matching live evidenceFingerprint',
      estimatedEffortWeight: 4,
    });
  } else if (target.externalKey === 'INC-77') {
    mandatoryUnknown++;
    missingEvidence.push({
      nodeKey: 'RESTRICTED',
      reason: 'RESTRICTED',
      detail: 'Linked blocker in SEC-INTERNAL is inaccessible to caller; fail-closed Kleene UNKNOWN triggered.',
    });
    policyResults.push({
      policyId: 'pol-inc-001',
      policySlug: 'POL-INC-001',
      policyName: 'Critical Incident Closure Guard',
      policyVersion: 1,
      enforcement: 'MANDATORY',
      value: 'UNKNOWN',
      verdictContribution: 'BLOCK',
      clauses: [
        {
          clauseSummary: 'ALL_LINKED_MATCH(BLOCKS) => statusCategory == done',
          operator: 'ALL_LINKED_MATCH',
          value: 'UNKNOWN',
          reason: restricted
            ? 'Restricted dependency detected — caller lacks read access; fail-closed UNKNOWN prevents silent ALLOW.'
            : 'Missing linked evidence.',
          affectedNodeKeys: ['RESTRICTED'],
        },
      ],
      summary: 'Fail-closed BLOCK: restricted blocking dependency evaluated to UNKNOWN.',
    });
    remediationSteps.push({
      order: 1,
      stepType: 'REQUEST_ACCESS_OR_ESCALATE',
      description: 'Escalate to Security Lead to verify restricted blocker status before closing INC-77.',
      responsibleOwners: ['Priya Nair (Security Lead)'],
      requiredRole: 'SECURITY_REVIEWER',
      blockingPolicyId: 'POL-INC-001',
      verifiableCondition: 'All linked blockers verified Done',
      estimatedEffortWeight: 12,
    });
  }

  const verdict = mandatoryFail > 0 || mandatoryUnknown > 0 ? 'BLOCK' : requiresReview ? 'REVIEW' : 'ALLOW';
  const riskScore = Math.min(100, mandatoryFail * 45 + mandatoryUnknown * 35 + indirectEffects.length * 15 + (requiresReview ? 15 : 0));

  const remediationPlan: RemediationPlan = {
    planId: `rem-${Date.now().toString(36)}`,
    canUnblock: true,
    summary:
      verdict === 'BLOCK'
        ? `Resolve ${mandatoryFail + mandatoryUnknown} mandatory blocker(s) in topological order, then obtain fresh independent approval.`
        : 'All hard prerequisites satisfied. Obtain independent SECURITY_REVIEWER approval to execute.',
    paths: [
      {
        pathId: 'path-direct-1',
        title: verdict === 'BLOCK' ? 'Direct Prerequisite Resolution & Fresh Approval' : 'Standard Independent Approval',
        strategy: verdict === 'BLOCK' ? 'DIRECT_PREREQUISITE_RESOLUTION' : 'SCOPED_RE_APPROVAL',
        steps: remediationSteps,
        totalWeight: remediationSteps.reduce((acc, s) => acc + s.estimatedEffortWeight, 0),
        satisfiesAllMandatory: true,
      },
    ],
  };

  return {
    simulationId: `sim-${Date.now().toString(36)}`,
    targetExternalKey: target.externalKey,
    actionType,
    targetTransitionName,
    verdict,
    riskScore,
    evidenceFingerprint,
    directEffects: [
      {
        nodeId: target.id,
        externalKey: target.externalKey,
        field: 'status',
        beforeValue: target.statusName ?? 'Open',
        afterValue: targetTransitionName,
      },
    ],
    indirectEffects,
    policyResults,
    invalidatedApprovalIds: state.actionRequests
      .filter((r) => r.targetExternalKey === target.externalKey && r.status === 'APPROVED')
      .map((r) => r.id),
    affectedOwners: Array.from(new Set(remediationSteps.flatMap((s) => s.responsibleOwners))),
    missingEvidence,
    cyclesEncountered: [],
    remediationPlan,
    createdAt: ts,
  };
}

let state: SimulatorState = createInitialState();

export const localSimulator = {
  getState(): SimulatorState {
    return state;
  },

  resetDemo(): SimulatorState {
    state = createInitialState();
    return state;
  },

  switchPersona(persona: 'RELEASE_ENG' | 'SECURITY_LEAD'): BootstrapContext {
    if (persona === 'RELEASE_ENG') {
      state.activePersona = {
        accountId: 'acc-dev1-rel',
        displayName: 'Aarav Mehta (Release Eng)',
        roles: ['RELEASE_APPROVER'],
      };
    } else {
      state.activePersona = {
        accountId: 'acc-dev2-sec',
        displayName: 'Priya Nair (Security Lead)',
        roles: ['GOVERNANCE_ADMIN', 'SECURITY_REVIEWER', 'AUDITOR'],
      };
    }
    return this.getBootstrapContext();
  },

  getBootstrapContext(moduleKey: BootstrapContext['moduleKey'] = 'aegis-global-page', issueKey?: string): BootstrapContext {
    return {
      callerAccountId: state.activePersona.accountId,
      callerDisplayName: state.activePersona.displayName,
      callerRoles: state.activePersona.roles,
      moduleKey,
      issueKey,
      governedProjects: ['REL', 'PAY', 'INFRA', 'SEC', 'QA'],
      demoMode: true,
      bridgeMode: 'LOCAL_SIMULATOR',
      lastSyncedAt: state.lastSyncedAt,
    };
  },

  getOverviewMetrics(): OverviewMetrics {
    const openFindings = state.findings.filter((f) => f.status === 'OPEN' || f.status === 'ACKNOWLEDGED');
    const pendingApprovals = state.actionRequests.filter((r) => r.status === 'PENDING_APPROVAL').length;
    const staleApprovals = state.actionRequests.filter((r) => r.status === 'STALE').length;
    const blockedExecutions24h = state.ledger.filter((e) => e.eventType === 'EXECUTION_BLOCKED').length;
    return {
      openCriticalFindings: openFindings.filter((f) => f.severity === 'CRITICAL').length,
      openTotalFindings: openFindings.length,
      pendingApprovals,
      staleApprovals,
      governedNodes: state.nodes.length,
      publishedPolicies: state.policies.filter((p) => p.lifecycleStatus === 'PUBLISHED').length,
      blockedExecutions24h,
      ledgerChainValid: this.verifyLedgerChain().valid,
      ledgerCount: state.ledger.length,
      recentLedger: [...state.ledger].reverse().slice(0, 8),
    };
  },

  getGraphSubgraph(rootKey = 'REL-101'): SubgraphView {
    const root = state.nodes.find((n) => n.externalKey === rootKey) ?? state.nodes[0];
    return {
      rootId: root.id,
      nodes: state.nodes,
      edges: state.edges,
      cycles: [],
      truncated: false,
      redactedCount: state.nodes.filter((n) => n.provenance.status === 'RESTRICTED').length,
      staleCount: state.nodes.filter((n) => n.provenance.status === 'STALE').length,
    };
  },

  runButterflySimulation(targetExternalKey: string, actionType: ActionType, targetTransitionName: string): SimulationResult {
    return runSimulationInternal(state, targetExternalKey, actionType, targetTransitionName);
  },

  requestGovernedAction(input: {
    targetExternalKey: string;
    actionType: ActionType;
    transitionName: string;
    rationale: string;
    actorType?: ActionRequest['actorType'];
    agentId?: string;
  }): ActionRequest {
    const sim = runSimulationInternal(state, input.targetExternalKey, input.actionType, input.transitionName);
    const target = state.nodes.find((n) => n.externalKey === input.targetExternalKey) ?? state.nodes[0];
    const ts = nowIso();
    const id = `req-${String(state.actionRequests.length + 1).padStart(3, '0')}`;
    const corrId = `corr-${id}`;
    const actorType = input.actorType ?? 'HUMAN';
    const requesterAccountId = actorType === 'HUMAN' ? state.activePersona.accountId : 'acc-dev1-rel';
    const requesterDisplayName =
      actorType === 'HUMAN'
        ? state.activePersona.displayName
        : input.agentId === 'mcp-meridian-release-bot'
          ? 'MeridianReleaseBot (via Aarav Mehta)'
          : 'AEGIS Guardian (via Aarav Mehta)';

    const actionFingerprint = pseudoSha256(`${CLOUD_ID}:${input.actionType}:${target.externalKey}:${input.transitionName}`);
    const status = sim.verdict === 'BLOCK' ? 'BLOCKED' : sim.verdict === 'REVIEW' ? 'PENDING_APPROVAL' : 'APPROVED';
    const approvals: ApprovalRecord[] =
      sim.verdict === 'REVIEW'
        ? [
            {
              id: `appr-${String(state.actionRequests.length + 1).padStart(3, '0')}`,
              actionRequestId: id,
              stageIndex: 0,
              requiredRole: 'SECURITY_REVIEWER',
              decision: 'PENDING',
              actionFingerprint,
              evidenceFingerprint: sim.evidenceFingerprint,
              evidenceDependencyKeys: ['SEC-42', 'QA-18', 'PAY-204', 'INFRA-09'],
              createdAt: ts,
            },
          ]
        : [];

    const req: ActionRequest = {
      id,
      correlationId: corrId,
      requesterAccountId,
      requesterDisplayName,
      actorType,
      agentId: input.agentId,
      actionType: input.actionType,
      targetNodeId: target.id,
      targetExternalKey: target.externalKey,
      targetTitle: target.title,
      parameters: { transitionName: input.transitionName, rationale: input.rationale },
      verdict: sim.verdict,
      status,
      actionFingerprint,
      evidenceFingerprint: sim.evidenceFingerprint,
      liveEvidenceFingerprint: sim.evidenceFingerprint,
      simulation: sim,
      approvals,
      expiresAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
      createdAt: ts,
      updatedAt: ts,
    };
    state.actionRequests.unshift(req);

    appendLedger(state, {
      correlationId: corrId,
      eventType: 'ACTION_REQUESTED',
      actorAccountId: requesterAccountId,
      actorDisplayName: requesterDisplayName,
      actorType,
      agentId: input.agentId,
      targetExternalKey: target.externalKey,
      actionRequestId: id,
      verdict: sim.verdict,
      actionFingerprint,
      evidenceFingerprint: sim.evidenceFingerprint,
      payload: { transitionName: input.transitionName, rationale: input.rationale, riskScore: sim.riskScore },
    });

    return req;
  },

  decideApproval(approvalId: string, decision: 'APPROVED' | 'REJECTED', rationale: string): { ok: true; request: ActionRequest } | { ok: false; code: string; message: string } {
    const req = state.actionRequests.find((r) => r.approvals.some((a) => a.id === approvalId));
    if (!req) return { ok: false, code: 'NOT_FOUND', message: 'Approval record not found.' };
    const appr = req.approvals.find((a) => a.id === approvalId)!;

    // Server-enforced Separation of Duties
    if (decision === 'APPROVED' && state.activePersona.accountId === req.requesterAccountId) {
      appendLedger(state, {
        correlationId: req.correlationId,
        eventType: 'SECURITY_VIOLATION_ATTEMPT',
        actorAccountId: state.activePersona.accountId,
        actorDisplayName: state.activePersona.displayName,
        actorType: 'HUMAN',
        targetExternalKey: req.targetExternalKey,
        actionRequestId: req.id,
        verdict: 'BLOCK',
        payload: { violation: 'SOD_VIOLATION', message: 'Requester attempted to self-approve their own high-risk action.' },
      });
      return {
        ok: false,
        code: 'SOD_VIOLATION',
        message: 'Separation of Duties violation: requester cannot approve their own high-risk action. Switch persona to Security Lead.',
      };
    }

    const liveFP = computeEvidenceFingerprintForTarget(state, req.targetExternalKey);
    if (decision === 'APPROVED' && liveFP !== appr.evidenceFingerprint) {
      appr.decision = 'STALE';
      req.status = 'STALE';
      return {
        ok: false,
        code: 'STALE_BEFORE_APPROVAL',
        message: 'Underlying evidence drifted before sign-off. Run a fresh simulation.',
      };
    }

    const ts = nowIso();
    appr.decision = decision;
    appr.approverAccountId = state.activePersona.accountId;
    appr.approverDisplayName = state.activePersona.displayName;
    appr.rationale = rationale;
    appr.decidedAt = ts;
    req.status = decision === 'APPROVED' ? 'APPROVED' : 'REJECTED';
    req.updatedAt = ts;

    appendLedger(state, {
      correlationId: req.correlationId,
      eventType: decision === 'APPROVED' ? 'APPROVAL_GRANTED' : 'APPROVAL_REJECTED',
      actorAccountId: state.activePersona.accountId,
      actorDisplayName: state.activePersona.displayName,
      actorType: 'HUMAN',
      targetExternalKey: req.targetExternalKey,
      actionRequestId: req.id,
      verdict: decision === 'APPROVED' ? 'ALLOW' : 'BLOCK',
      actionFingerprint: appr.actionFingerprint,
      evidenceFingerprint: appr.evidenceFingerprint,
      payload: { approvalId, rationale },
    });

    return { ok: true, request: req };
  },

  simulateJiraStatusChange(issueKey: string, newStatusName: string, newCategory: StatusCategory): { invalidatedCount: number } {
    const node = state.nodes.find((n) => n.externalKey === issueKey);
    if (!node) return { invalidatedCount: 0 };
    const prevStatus = node.statusName;
    const ts = nowIso();
    node.statusName = newStatusName;
    node.statusCategory = newCategory;
    node.updatedAt = ts;
    node.provenance.fetchedAt = ts;

    let invalidatedCount = 0;

    if (newCategory !== 'done') {
      // Reverse-dependency Radar invalidation
      for (const req of state.actionRequests) {
        if (req.status === 'APPROVED' || req.status === 'PENDING_APPROVAL') {
          const dependsOnChanged = req.approvals.some((a) => a.evidenceDependencyKeys.includes(issueKey));
          if (dependsOnChanged) {
            invalidatedCount++;
            req.status = 'STALE';
            req.liveEvidenceFingerprint = computeEvidenceFingerprintForTarget(state, req.targetExternalKey);
            req.updatedAt = ts;
            for (const a of req.approvals) {
              a.decision = 'STALE';
              a.invalidatedAt = ts;
              a.invalidationReason = `Dependency ${issueKey} transitioned ${prevStatus} → ${newStatusName}`;
            }
            const findingId = `fnd-${String(state.findings.length + 1).padStart(3, '0')}`;
            state.findings.unshift({
              id: findingId,
              dedupeKey: `STALE_APPROVAL:${req.targetExternalKey}:${issueKey}`,
              findingType: 'STALE_APPROVAL',
              severity: 'CRITICAL',
              status: 'OPEN',
              targetExternalKey: req.targetExternalKey,
              targetTitle: req.targetTitle,
              relatedApprovalId: req.approvals[0]?.id,
              relatedPolicySlug: 'POL-SEC-001',
              triggerEventId: `avi:jira:updated:issue:${Date.now().toString(36)}`,
              summary: `Approval invalidated for ${req.targetExternalKey}: ${issueKey} reopened`,
              details: `Integrity Radar observed ${issueKey} transition "${prevStatus}" → "${newStatusName}". Bound evidenceFingerprint no longer matches live Jira state.`,
              ownerDisplayName: node.assigneeDisplayName,
              firstDetectedAt: ts,
              lastSeenAt: ts,
            });
            appendLedger(state, {
              correlationId: req.correlationId,
              eventType: 'APPROVAL_INVALIDATED',
              actorAccountId: 'system-radar',
              actorDisplayName: 'Integrity Radar (avi:jira:updated:issue)',
              actorType: 'SYSTEM',
              targetExternalKey: req.targetExternalKey,
              actionRequestId: req.id,
              verdict: 'BLOCK',
              actionFingerprint: req.actionFingerprint,
              evidenceFingerprint: req.liveEvidenceFingerprint,
              payload: { changedIssue: issueKey, from: prevStatus, to: newStatusName, previousFP: req.evidenceFingerprint },
            });
          }
        }
      }
    } else {
      // Auto-resolve open findings for this dependency
      for (const f of state.findings) {
        if (f.status === 'OPEN' && f.dedupeKey.includes(issueKey)) {
          f.status = 'RESOLVED';
          f.resolvedAt = ts;
          appendLedger(state, {
            correlationId: `corr-res-${f.id}`,
            eventType: 'FINDING_RESOLVED',
            actorAccountId: 'system-radar',
            actorDisplayName: 'Integrity Radar',
            actorType: 'SYSTEM',
            targetExternalKey: f.targetExternalKey,
            payload: { findingId: f.id, resolvedByIssue: issueKey },
          });
        }
      }
    }

    return { invalidatedCount };
  },

  executeApprovedAction(actionRequestId: string, actorType: ActionRequest['actorType'] = 'MCP_AGENT', agentId?: string): {
    ok: boolean;
    status: ActionRequest['status'];
    message: string;
    request?: ActionRequest;
  } {
    const req = state.actionRequests.find((r) => r.id === actionRequestId);
    if (!req) return { ok: false, status: 'FAILED', message: 'Action request not found.' };

    // Check Agent Kill Switch
    if (agentId) {
      const agent = state.agents.find((a) => a.agentId === agentId);
      if (agent && agent.status === 'PAUSED') {
        return { ok: false, status: 'BLOCKED', message: `BLOCK: AGENT_PAUSED — ${agent.displayName} is currently paused by Governance Admin.` };
      }
    }

    const liveFP = computeEvidenceFingerprintForTarget(state, req.targetExternalKey);
    const liveSim = runSimulationInternal(state, req.targetExternalKey, req.actionType, req.parameters.transitionName);
    req.liveEvidenceFingerprint = liveFP;
    req.simulation = liveSim;
    const ts = nowIso();

    if (req.status === 'CONSUMED') {
      return { ok: true, status: 'CONSUMED', message: 'Idempotent replay: already executed and verified.', request: req };
    }

    if (req.status !== 'APPROVED' || liveFP !== req.evidenceFingerprint || liveSim.verdict === 'BLOCK') {
      req.status = 'STALE';
      req.updatedAt = ts;
      for (const a of req.approvals) {
        if (a.decision === 'APPROVED') {
          a.decision = 'STALE';
          a.invalidatedAt = ts;
          a.invalidationReason = 'Synchronous Action Gateway live revalidation detected evidenceFingerprint drift.';
        }
      }
      if (agentId) {
        const agent = state.agents.find((a) => a.agentId === agentId);
        if (agent) agent.blockedLastHour++;
      }
      appendLedger(state, {
        correlationId: req.correlationId,
        eventType: 'EXECUTION_BLOCKED',
        actorAccountId: state.activePersona.accountId,
        actorDisplayName: agentId ? `${agentId} (Governed Agent)` : state.activePersona.displayName,
        actorType,
        agentId,
        targetExternalKey: req.targetExternalKey,
        actionRequestId: req.id,
        verdict: 'BLOCK',
        actionFingerprint: req.actionFingerprint,
        evidenceFingerprint: liveFP,
        payload: {
          reason: 'STALE_APPROVAL_FINGERPRINT_MISMATCH',
          approvedFingerprint: req.evidenceFingerprint,
          liveFingerprint: liveFP,
          failedPolicies: liveSim.policyResults.filter((p) => p.value !== 'TRUE').map((p) => p.policySlug),
        },
      });
      return {
        ok: false,
        status: 'BLOCKED',
        message: `EXECUTION BLOCKED: Live evidenceFingerprint (${liveFP.slice(0, 12)}) != approved (${req.evidenceFingerprint.slice(0, 12)}). Mandatory policy failed.`,
        request: req,
      };
    }

    // Verified execution!
    const target = state.nodes.find((n) => n.externalKey === req.targetExternalKey);
    if (target) {
      target.statusName = req.parameters.transitionName;
      target.statusCategory = 'done';
      target.updatedAt = ts;
    }
    req.status = 'CONSUMED';
    req.executedAt = ts;
    req.verifiedJiraStatus = req.parameters.transitionName;
    req.updatedAt = ts;
    for (const a of req.approvals) a.decision = 'CONSUMED';

    appendLedger(state, {
      correlationId: req.correlationId,
      eventType: 'EXECUTION_VERIFIED',
      actorAccountId: state.activePersona.accountId,
      actorDisplayName: agentId ? `${agentId} (Governed Agent)` : state.activePersona.displayName,
      actorType,
      agentId,
      targetExternalKey: req.targetExternalKey,
      actionRequestId: req.id,
      verdict: 'ALLOW',
      actionFingerprint: req.actionFingerprint,
      evidenceFingerprint: liveFP,
      payload: { verifiedJiraStatus: req.parameters.transitionName, postCheckMatched: true },
    });

    return {
      ok: true,
      status: 'CONSUMED',
      message: `Executed & verified: ${req.targetExternalKey} transitioned to "${req.parameters.transitionName}".`,
      request: req,
    };
  },

  publishPolicy(policyId: string): Policy | null {
    const pol = state.policies.find((p) => p.id === policyId);
    if (!pol) return null;
    pol.lifecycleStatus = 'PUBLISHED';
    pol.approvedBy = state.activePersona.displayName;
    pol.updatedAt = nowIso();
    appendLedger(state, {
      correlationId: `corr-pol-${pol.id}`,
      eventType: 'POLICY_PUBLISHED',
      actorAccountId: state.activePersona.accountId,
      actorDisplayName: state.activePersona.displayName,
      actorType: 'HUMAN',
      payload: { policySlug: pol.slug, version: pol.currentVersion, origin: pol.origin },
    });
    return pol;
  },

  createPolicyDraft(input: {
    slug: string;
    name: string;
    description: string;
    enforcement: Policy['enforcement'];
    onFailure: Policy['onFailure'];
    onUnknown: Policy['onUnknown'];
    projectKey: string;
    targetStatus: string;
    linkedProjectKey: string;
    requireSoD: boolean;
  }): Policy {
    const ts = nowIso();
    const pol: Policy = {
      id: `pol-custom-${Date.now().toString(36)}`,
      cloudId: CLOUD_ID,
      slug: input.slug.toUpperCase(),
      name: input.name,
      description: input.description,
      enforcement: input.enforcement,
      onFailure: input.onFailure,
      onUnknown: input.onUnknown,
      currentVersion: 1,
      lifecycleStatus: 'DRAFT',
      scope: {
        projectKeys: [input.projectKey],
        issueTypes: ['Release', 'Story'],
        actionTypes: ['JIRA_TRANSITION_ISSUE'],
        targetStatuses: [input.targetStatus],
      },
      ast: input.requireSoD
        ? { op: 'REQUIRES_INDEPENDENT_APPROVAL', roles: ['SECURITY_REVIEWER'], minApprovers: 1 }
        : {
            op: 'ALL_LINKED_MATCH',
            edgeTypes: ['BLOCKS', 'DEPENDS_ON'],
            direction: 'INCOMING',
            filterProjectKeys: [input.linkedProjectKey],
            maxDepth: 3,
            predicate: { statusCategoryIn: ['done'] },
          },
      requiredApproverRoles: input.requireSoD ? ['SECURITY_REVIEWER'] : [],
      requireIndependentApproval: input.requireSoD,
      approvalTtlHours: 24,
      origin: 'MANUAL',
      policyHash: pseudoSha256(`${input.slug}:v1:${ts}`),
      createdBy: state.activePersona.displayName,
      updatedAt: ts,
    };
    state.policies.unshift(pol);
    return pol;
  },

  toggleAgentStatus(agentId: string): AgentProfile | null {
    const agent = state.agents.find((a) => a.agentId === agentId);
    if (!agent) return null;
    agent.status = agent.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    return agent;
  },

  acknowledgeFinding(findingId: string): void {
    const f = state.findings.find((x) => x.id === findingId);
    if (f && f.status === 'OPEN') f.status = 'ACKNOWLEDGED';
  },

  linkConfluencePolicy(
    policyId: string,
    confluencePageId: string,
    confluencePageTitle?: string
  ): { policy: Policy; pageVersion: number; driftDetected: boolean } {
    const pol = state.policies.find((p) => p.id === policyId);
    if (!pol) {
      throw new Error(`NOT_FOUND: Policy ${policyId} not found.`);
    }
    const cleanId = confluencePageId.trim();
    const isDriftDemo = cleanId.toLowerCase().includes('drift');
    const pageVersion = pol.confluencePageVersion ? pol.confluencePageVersion : 1;
    const liveVersion = isDriftDemo ? pageVersion + 1 : pageVersion;
    pol.confluencePageId = cleanId;
    pol.confluencePageTitle = confluencePageTitle ?? `Confluence Governance Spec (${cleanId})`;
    pol.confluencePageVersion = pageVersion;
    pol.confluenceLiveVersion = liveVersion;
    pol.updatedAt = nowIso();
    appendLedger(state, {
      correlationId: `corr-conf-${pol.id}`,
      eventType: 'POLICY_PUBLISHED',
      actorAccountId: state.activePersona.accountId,
      actorDisplayName: state.activePersona.displayName,
      actorType: 'HUMAN',
      payload: {
        action: 'CONFLUENCE_POLICY_LINKED',
        policySlug: pol.slug,
        confluencePageId: cleanId,
        pageVersion,
        liveVersion,
        driftDetected: liveVersion > pageVersion,
      },
    });
    return { policy: pol, pageVersion, driftDetected: liveVersion > pageVersion };
  },

  syncJiraProjects(projectKeys: string[]): {
    syncedNodes: number;
    syncedEdges: number;
    durationMs: number;
    findingsOpened: number;
  } {
    const ts = nowIso();
    const normalized = projectKeys.map((k) => k.trim().toUpperCase()).filter(Boolean);
    state.lastSyncedAt = ts;
    for (const cov of state.coverage) {
      if (normalized.length === 0 || normalized.includes(cov.projectKey)) {
        cov.lastSyncedAt = ts;
      }
    }
    const syncedNodes =
      normalized.length === 0
        ? state.nodes.length
        : state.nodes.filter((n) => (n.projectKey ? normalized.includes(n.projectKey) : false)).length;
    const syncedEdges = state.edges.length;
    return { syncedNodes, syncedEdges, durationMs: 148, findingsOpened: 0 };
  },

  upsertRoleAssignment(input: {
    accountId: string;
    displayName: string;
    role: GovernanceRole;
    projectScope: string[];
  }): { assignment: GovernanceRoleAssignment } {
    const ts = nowIso();
    const scope = input.projectScope.map((s) => s.trim().toUpperCase()).filter(Boolean);
    const existing = state.roleAssignments.find(
      (r) => r.accountId === input.accountId.trim() && r.role === input.role
    );
    if (existing) {
      existing.displayName = input.displayName.trim() || existing.displayName;
      existing.projectScope = scope.length > 0 ? scope : ['*'];
      existing.assignedBy = state.activePersona.displayName;
      existing.assignedAt = ts;
      return { assignment: existing };
    }
    const assignment: GovernanceRoleAssignment = {
      id: `role-${Date.now().toString(36)}`,
      accountId: input.accountId.trim(),
      displayName: input.displayName.trim() || input.accountId.trim(),
      role: input.role,
      projectScope: scope.length > 0 ? scope : ['*'],
      assignedBy: state.activePersona.displayName,
      assignedAt: ts,
    };
    state.roleAssignments.unshift(assignment);
    return { assignment };
  },

  verifyLedgerChain(): ChainVerificationResult {
    let prevHash = GENESIS_HASH;
    for (const entry of state.ledger) {
      if (entry.prevHash !== prevHash) {
        return {
          valid: false,
          checkedCount: state.ledger.length,
          firstBrokenSeq: entry.seq,
          latestHash: state.ledger[state.ledger.length - 1]?.entryHash ?? GENESIS_HASH,
          verifiedAt: nowIso(),
        };
      }
      prevHash = entry.entryHash;
    }
    return {
      valid: true,
      checkedCount: state.ledger.length,
      latestHash: prevHash,
      verifiedAt: nowIso(),
    };
  },
};
