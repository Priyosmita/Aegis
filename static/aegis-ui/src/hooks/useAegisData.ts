// TanStack Query hook aggregating all live AEGIS read queries via aegisBridge.
// Zero mock data — starts with clean empty defaults until Forge backend responds.

import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { aegisBridge } from '@/api/bridge';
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
  issueKey: string
) {
  const queryClient = useQueryClient();

  const invalidateAll = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: AEGIS_QUERY_KEY });
  }, [queryClient]);

  const emptyBootstrap: BootstrapContext = {
    callerAccountId: '',
    callerDisplayName: 'Jira User',
    callerRoles: ['AUDITOR'],
    moduleKey,
    issueKey: issueKey || undefined,
    governedProjects: [],
    demoMode: false,
    bridgeMode: 'FORGE_LIVE',
    lastSyncedAt: '',
  };

  const bootstrapQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'bootstrap', moduleKey, issueKey],
    queryFn: () => aegisBridge.getBootstrapContext(moduleKey, issueKey || undefined),
  });

  const metricsQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'metrics'],
    queryFn: () => aegisBridge.getOverviewMetrics(),
  });

  const subgraphQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'subgraph', issueKey],
    queryFn: () => aegisBridge.getGraphSubgraph(issueKey),
  });

  const policiesQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'policies'],
    queryFn: () => aegisBridge.listPolicies(),
  });

  const approvalsQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'approvals'],
    queryFn: () => aegisBridge.listApprovals(),
  });

  const findingsQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'findings'],
    queryFn: () => aegisBridge.listIntegrityFindings(),
  });

  const ledgerQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'ledger'],
    queryFn: () => aegisBridge.queryEvidenceLedger(),
  });

  const agentActivityQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'agents'],
    queryFn: () => aegisBridge.listAgentActivity(),
  });

  const rolesQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'roles'],
    queryFn: () => aegisBridge.listRoleAssignments(),
  });

  const coverageQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'coverage'],
    queryFn: () => aegisBridge.getCoverageMap(),
  });

  const subgraph = subgraphQuery.data ?? EMPTY_SUBGRAPH;

  return {
    bootstrap: bootstrapQuery.data ?? emptyBootstrap,
    metrics: metricsQuery.data ?? EMPTY_METRICS,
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
