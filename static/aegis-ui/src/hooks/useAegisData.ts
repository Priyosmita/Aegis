// TanStack Query hook fetching the entire AEGIS workspace in ONE consolidated resolver call.
// Cuts Forge KVS reads and resolver invocations by 10x compared to separate per-resource queries.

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

  const snapshotQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'snapshot', moduleKey, issueKey],
    queryFn: () => aegisBridge.getWorkspaceSnapshot(moduleKey, issueKey),
  });

  const data = snapshotQuery.data;
  const subgraph = data?.subgraph ?? EMPTY_SUBGRAPH;

  return {
    bootstrap: data?.bootstrap ?? emptyBootstrap,
    metrics: data?.metrics ?? EMPTY_METRICS,
    subgraph,
    nodes: subgraph.nodes,
    policies: data?.policies ?? [],
    actionRequests: data?.actionRequests ?? [],
    findings: data?.findings ?? [],
    ledger: data?.ledger ?? [],
    agents: data?.agents ?? [],
    roleAssignments: data?.roleAssignments ?? [],
    coverage: data?.coverage ?? [],
    invalidateAll,
  };
}
