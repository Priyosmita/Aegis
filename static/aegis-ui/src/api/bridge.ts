// Pure Forge Bridge API Client mirroring docs/20-api-contracts.md 1-to-1.
// Zero mock data: talks directly to Forge backend resolvers inside Jira Cloud,
// and returns clean empty states when previewed outside a Forge iframe.

import type {
  ActionRequest,
  ActionType,
  AgentProfile,
  BootstrapContext,
  ChainVerificationResult,
  GovernanceRole,
  GovernanceRoleAssignment,
  IntegrityFinding,
  LedgerEntry,
  OverviewMetrics,
  Policy,
  ProjectCoverage,
  SimulationResult,
  SubgraphView,
} from '@shared/types';
import { invokeBridgeOrFallback } from '@/api/client';

export interface SyncProjectsResult {
  syncedNodes: number;
  syncedEdges: number;
  durationMs: number;
  findingsOpened: number;
}

export interface LinkConfluenceResult {
  policy: Policy;
  pageVersion: number;
  driftDetected: boolean;
}

export interface AgentActivityResult {
  agents: AgentProfile[];
  recentActions: ActionRequest[];
}

export interface CoverageMapResult {
  projects: ProjectCoverage[];
}

export interface PolicyDraftPayload {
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
}

const EMPTY_SUBGRAPH: SubgraphView = {
  rootId: '',
  nodes: [],
  edges: [],
  cycles: [],
  truncated: false,
  redactedCount: 0,
  staleCount: 0,
};

const EMPTY_METRICS: OverviewMetrics = {
  openCriticalFindings: 0,
  openTotalFindings: 0,
  pendingApprovals: 0,
  staleApprovals: 0,
  governedNodes: 0,
  publishedPolicies: 0,
  blockedExecutions24h: 0,
  ledgerChainValid: true,
  ledgerCount: 0,
  recentLedger: [],
};

const EMPTY_CHAIN: ChainVerificationResult = {
  valid: true,
  checkedCount: 0,
  latestHash: '0'.repeat(64),
  verifiedAt: new Date().toISOString(),
};

const notInForgeError = () => {
  throw new Error('FORGE_BRIDGE_REQUIRED: Open AEGIS inside Jira Cloud to invoke live backend resolvers.');
};

export interface WorkspaceSnapshot {
  bootstrap: BootstrapContext;
  metrics: OverviewMetrics;
  subgraph: SubgraphView;
  policies: Policy[];
  actionRequests: ActionRequest[];
  findings: IntegrityFinding[];
  ledger: LedgerEntry[];
  agents: AgentProfile[];
  roleAssignments: GovernanceRoleAssignment[];
  coverage: ProjectCoverage[];
}

export const aegisBridge = {
  getWorkspaceSnapshot(moduleKey: BootstrapContext['moduleKey'] = 'aegis-global-page', issueKey = '') {
    return invokeBridgeOrFallback<WorkspaceSnapshot>(
      'getWorkspaceSnapshot',
      { moduleKey, rootKey: issueKey },
      () => ({
        bootstrap: {
          callerAccountId: '',
          callerDisplayName: 'Outside Jira',
          callerRoles: ['AUDITOR'],
          moduleKey,
          issueKey: issueKey || undefined,
          governedProjects: [],
          demoMode: false,
          bridgeMode: 'FORGE_LIVE',
          lastSyncedAt: '',
        },
        metrics: EMPTY_METRICS,
        subgraph: EMPTY_SUBGRAPH,
        policies: [],
        actionRequests: [],
        findings: [],
        ledger: [],
        agents: [],
        roleAssignments: [],
        coverage: [],
      })
    );
  },

  getBootstrapContext(moduleKey: BootstrapContext['moduleKey'] = 'aegis-global-page', issueKey?: string) {
    return invokeBridgeOrFallback<BootstrapContext>(
      'getBootstrapContext',
      { moduleKey, issueKey },
      () => ({
        callerAccountId: '',
        callerDisplayName: 'Outside Jira',
        callerRoles: ['AUDITOR'],
        moduleKey,
        issueKey,
        governedProjects: [],
        demoMode: false,
        bridgeMode: 'FORGE_LIVE',
        lastSyncedAt: '',
      })
    );
  },

  getOverviewMetrics(projectKey?: string) {
    return invokeBridgeOrFallback<OverviewMetrics>(
      'getOverviewMetrics',
      projectKey ? { projectKey } : {},
      () => EMPTY_METRICS
    );
  },

  syncJiraProjects(projectKeys: string[], fullSync = false) {
    return invokeBridgeOrFallback<SyncProjectsResult>(
      'syncJiraProjects',
      { projectKeys, fullSync },
      notInForgeError
    );
  },

  getGraphSubgraph(rootKey = '', direction: 'BOTH' | 'INCOMING' | 'OUTGOING' = 'BOTH', maxDepth = 4) {
    return invokeBridgeOrFallback<SubgraphView>(
      'getGraphSubgraph',
      { rootKey, direction, maxDepth },
      () => EMPTY_SUBGRAPH
    );
  },

  runButterflySimulation(targetExternalKey: string, actionType: ActionType, targetTransitionName: string) {
    return invokeBridgeOrFallback<SimulationResult>(
      'runButterflySimulation',
      {
        targetExternalKey,
        actionType,
        parameters: { transitionName: targetTransitionName },
      },
      notInForgeError
    );
  },

  listPolicies(filters?: { lifecycleStatus?: Policy['lifecycleStatus']; projectKey?: string }) {
    return invokeBridgeOrFallback<Policy[]>('listPolicies', filters ?? {}, () => []);
  },

  savePolicyDraft(input: PolicyDraftPayload) {
    return invokeBridgeOrFallback<{ policy: Policy }>('savePolicyDraft', { ...input }, notInForgeError);
  },

  publishPolicyVersion(policyId: string, version = 1, rationale = 'Published via AEGIS Policy Studio') {
    return invokeBridgeOrFallback<{ policy: Policy | null }>(
      'publishPolicyVersion',
      { policyId, version, rationale },
      notInForgeError
    );
  },

  linkConfluencePolicy(policyId: string, confluencePageId: string) {
    return invokeBridgeOrFallback<LinkConfluenceResult>(
      'linkConfluencePolicy',
      { policyId, confluencePageId },
      notInForgeError
    );
  },

  requestGovernedAction(input: {
    targetExternalKey: string;
    actionType: ActionType;
    transitionName: string;
    rationale: string;
    actorType?: ActionRequest['actorType'];
    agentId?: string;
  }) {
    return invokeBridgeOrFallback<ActionRequest>('requestGovernedAction', { ...input }, notInForgeError);
  },

  executeApprovedAction(actionRequestId: string, actorType: ActionRequest['actorType'] = 'MCP_AGENT', agentId?: string) {
    return invokeBridgeOrFallback<{ ok: boolean; status: ActionRequest['status']; message: string }>(
      'executeApprovedAction',
      { actionRequestId, idempotencyKey: `${actionRequestId}-${Date.now()}`, actorType, agentId },
      notInForgeError
    );
  },

  listApprovals() {
    return invokeBridgeOrFallback<ActionRequest[]>('listApprovals', {}, () => []);
  },

  decideApproval(approvalId: string, decision: 'APPROVED' | 'REJECTED', rationale: string) {
    return invokeBridgeOrFallback<{ ok: true } | { ok: false; code?: string; message: string }>(
      'decideApproval',
      { approvalId, decision, rationale },
      notInForgeError
    );
  },

  listIntegrityFindings() {
    return invokeBridgeOrFallback<IntegrityFinding[]>('listIntegrityFindings', {}, () => []);
  },

  runRadarScanNow(projectKeys?: string[]) {
    return invokeBridgeOrFallback<{ scannedNodes: number; invalidatedCount?: number }>(
      'runRadarScanNow',
      projectKeys ? { projectKeys } : {},
      () => ({ scannedNodes: 0, invalidatedCount: 0 })
    );
  },

  acknowledgeFinding(findingId: string, note?: string) {
    return invokeBridgeOrFallback<{ ok: boolean }>('acknowledgeFinding', { findingId, note }, notInForgeError);
  },

  queryEvidenceLedger() {
    return invokeBridgeOrFallback<LedgerEntry[]>('queryEvidenceLedger', {}, () => []);
  },

  verifyLedgerChain() {
    return invokeBridgeOrFallback<ChainVerificationResult>('verifyLedgerChain', {}, () => EMPTY_CHAIN);
  },

  listAgentActivity() {
    return invokeBridgeOrFallback<AgentActivityResult>('listAgentActivity', {}, () => ({
      agents: [],
      recentActions: [],
    }));
  },

  toggleAgentStatus(agentId: string, nextStatus?: AgentProfile['status']) {
    return invokeBridgeOrFallback<{ agent: AgentProfile | null }>(
      'toggleAgentStatus',
      nextStatus ? { agentId, status: nextStatus } : { agentId },
      notInForgeError
    );
  },

  runAgentHarnessTool(toolName: string, agentId: string, args: Record<string, unknown> = {}) {
    return invokeBridgeOrFallback<{ verdict: string; output: unknown }>(
      'runAgentHarnessTool',
      { toolName, agentId, args },
      notInForgeError
    );
  },

  listRoleAssignments() {
    return invokeBridgeOrFallback<GovernanceRoleAssignment[]>('listRoleAssignments', {}, () => []);
  },

  upsertRoleAssignment(input: {
    accountId: string;
    displayName: string;
    role: GovernanceRole;
    projectScope: string[];
  }) {
    return invokeBridgeOrFallback<{ assignment: GovernanceRoleAssignment }>(
      'upsertRoleAssignment',
      { ...input },
      notInForgeError
    );
  },

  getCoverageMap() {
    return invokeBridgeOrFallback<CoverageMapResult>('getCoverageMap', {}, () => ({ projects: [] }));
  },

  resetGovernanceState() {
    return invokeBridgeOrFallback<{ ok: boolean }>('seedDemoOrganization', { resetExisting: true }, notInForgeError);
  },
};
