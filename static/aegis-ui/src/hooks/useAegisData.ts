// TanStack Query hook aggregating all AEGIS read queries via aegisBridge.
// Inside Forge Cloud (`isRunningInsideForge()`), starts with clean EMPTY defaults so
// ONLY real Jira / Confluence / Rovo data ever renders (zero mock leakage).
// Outside Forge (`localhost:3000`), uses localSimulator for standalone UI preview.

import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { aegisBridge } from '@/api/bridge';
import { isRunningInsideForge } from '@/api/client';
import { localSimulator } from '@/api/simulator';
import type { BootstrapContext, OverviewMetrics, SubgraphView } from '@shared/types';

export const AEGIS_QUERY_KEY = ['aegis'] as const;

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

export function useAegisData(
  moduleKey: BootstrapContext['moduleKey'],
  issueKey: string,
  rootKey = 'REL-101'
) {
  const queryClient = useQueryClient();
  const inForge = isRunningInsideForge();

  const invalidateAll = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: AEGIS_QUERY_KEY });
  }, [queryClient]);

  const sim = localSimulator.getState();

  const emptyBootstrap: BootstrapContext = {
    callerAccountId: '',
    callerDisplayName: 'Loading Jira user…',
    callerRoles: ['AUDITOR'],
    moduleKey,
    issueKey,
    governedProjects: [],
    demoMode: false,
    bridgeMode: 'FORGE_LIVE',
    lastSyncedAt: '',
  };

  const bootstrapQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'bootstrap', moduleKey, issueKey],
    queryFn: () => aegisBridge.getBootstrapContext(moduleKey, issueKey),
    placeholderData: () => (inForge ? emptyBootstrap : localSimulator.getBootstrapContext(moduleKey, issueKey)),
  });

  const metricsQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'metrics'],
    queryFn: () => aegisBridge.getOverviewMetrics(),
    placeholderData: () => (inForge ? EMPTY_METRICS : localSimulator.getOverviewMetrics()),
  });

  const subgraphQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'subgraph', inForge ? issueKey : rootKey],
    queryFn: () => aegisBridge.getGraphSubgraph(inForge ? issueKey : rootKey),
    placeholderData: () => (inForge ? EMPTY_SUBGRAPH : localSimulator.getGraphSubgraph(rootKey)),
  });

  const policiesQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'policies'],
    queryFn: () => aegisBridge.listPolicies(),
    placeholderData: () => (inForge ? [] : [...sim.policies]),
  });

  const approvalsQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'approvals'],
    queryFn: () => aegisBridge.listApprovals(),
    placeholderData: () => (inForge ? [] : [...sim.actionRequests]),
  });

  const findingsQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'findings'],
    queryFn: () => aegisBridge.listIntegrityFindings(),
    placeholderData: () => (inForge ? [] : [...sim.findings]),
  });

  const ledgerQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'ledger'],
    queryFn: () => aegisBridge.queryEvidenceLedger(),
    placeholderData: () => (inForge ? [] : [...sim.ledger]),
  });

  const agentActivityQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'agents'],
    queryFn: () => aegisBridge.listAgentActivity(),
    placeholderData: () => (inForge ? { agents: [], recentActions: [] } : { agents: [...sim.agents], recentActions: [...sim.actionRequests] }),
  });

  const rolesQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'roles'],
    queryFn: () => aegisBridge.listRoleAssignments(),
    placeholderData: () => (inForge ? [] : [...sim.roleAssignments]),
  });

  const coverageQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'coverage'],
    queryFn: () => aegisBridge.getCoverageMap(),
    placeholderData: () => (inForge ? { projects: [] } : { projects: [...sim.coverage] }),
  });

  const subgraph = subgraphQuery.data ?? (inForge ? EMPTY_SUBGRAPH : localSimulator.getGraphSubgraph(rootKey));

  return {
    bootstrap: bootstrapQuery.data ?? (inForge ? emptyBootstrap : localSimulator.getBootstrapContext(moduleKey, issueKey)),
    metrics: metricsQuery.data ?? (inForge ? EMPTY_METRICS : localSimulator.getOverviewMetrics()),
    subgraph,
    nodes: subgraph.nodes,
    policies: policiesQuery.data ?? [],
    actionRequests: approvalsQuery.data ?? [],
    findings: findingsQuery.data ?? [],
    ledger: ledgerQuery.data ?? [],
    agents: agentActivityQuery.data?.agents ?? [],
    roleAssignments: rolesQuery.data ?? [],
    coverage: coverageQuery.data?.projects ?? [],
    invalidateAll,
  };
}
