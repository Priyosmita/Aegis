// TanStack Query hook aggregating all AEGIS read queries via aegisBridge.
// Automatically invalidates on JIRA_ISSUE_CHANGED events or mutations.

import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { aegisBridge } from '@/api/bridge';
import { localSimulator } from '@/api/simulator';
import type { BootstrapContext } from '@shared/types';

export const AEGIS_QUERY_KEY = ['aegis'] as const;

export function useAegisData(
  moduleKey: BootstrapContext['moduleKey'],
  issueKey: string,
  rootKey = 'REL-101'
) {
  const queryClient = useQueryClient();

  const invalidateAll = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: AEGIS_QUERY_KEY });
  }, [queryClient]);

  // Seed initialData from localSimulator so first paint is instant with zero white flash,
  // while Forge bridge queries transparently override when embedded inside Jira Cloud.
  const sim = localSimulator.getState();

  const bootstrapQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'bootstrap', moduleKey, issueKey],
    queryFn: () => aegisBridge.getBootstrapContext(moduleKey, issueKey),
    initialData: () => localSimulator.getBootstrapContext(moduleKey, issueKey),
  });

  const metricsQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'metrics'],
    queryFn: () => aegisBridge.getOverviewMetrics(),
    initialData: () => localSimulator.getOverviewMetrics(),
  });

  const subgraphQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'subgraph', rootKey],
    queryFn: () => aegisBridge.getGraphSubgraph(rootKey),
    initialData: () => localSimulator.getGraphSubgraph(rootKey),
  });

  const policiesQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'policies'],
    queryFn: () => aegisBridge.listPolicies(),
    initialData: () => [...sim.policies],
  });

  const approvalsQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'approvals'],
    queryFn: () => aegisBridge.listApprovals(),
    initialData: () => [...sim.actionRequests],
  });

  const findingsQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'findings'],
    queryFn: () => aegisBridge.listIntegrityFindings(),
    initialData: () => [...sim.findings],
  });

  const ledgerQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'ledger'],
    queryFn: () => aegisBridge.queryEvidenceLedger(),
    initialData: () => [...sim.ledger],
  });

  const agentActivityQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'agents'],
    queryFn: () => aegisBridge.listAgentActivity(),
    initialData: () => ({ agents: [...sim.agents], recentActions: [...sim.actionRequests] }),
  });

  const rolesQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'roles'],
    queryFn: () => aegisBridge.listRoleAssignments(),
    initialData: () => [...sim.roleAssignments],
  });

  const coverageQuery = useQuery({
    queryKey: [...AEGIS_QUERY_KEY, 'coverage'],
    queryFn: () => aegisBridge.getCoverageMap(),
    initialData: () => ({ projects: [...sim.coverage] }),
  });

  return {
    bootstrap: bootstrapQuery.data,
    metrics: metricsQuery.data,
    subgraph: subgraphQuery.data,
    nodes: subgraphQuery.data.nodes,
    policies: policiesQuery.data,
    actionRequests: approvalsQuery.data,
    findings: findingsQuery.data,
    ledger: ledgerQuery.data,
    agents: agentActivityQuery.data.agents,
    roleAssignments: rolesQuery.data,
    coverage: coverageQuery.data.projects,
    invalidateAll,
  };
}
