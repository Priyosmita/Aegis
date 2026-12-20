// Multi-Scenario Butterfly Comparison Helper (BE-13).
// Runs 2..4 counterfactual simulations side-by-side and ranks by lowest risk score.
// Zero @forge/* imports.

import type { ActionType, GraphEdge, GraphNode, Policy, SimulationResult } from '../../shared/types';
import { runButterflySimulation } from './index';

export interface ScenarioSpec {
  targetExternalKey: string;
  actionType: ActionType;
  targetTransitionName: string;
}

export interface ScenarioComparisonResult {
  scenarios: SimulationResult[];
  recommendedIndex: number;
  summary: string;
}

export function compareButterflyScenarios(input: {
  cloudId: string;
  scenarios: ScenarioSpec[];
  nodes: readonly GraphNode[];
  edges: readonly GraphEdge[];
  policies: readonly Policy[];
}): ScenarioComparisonResult {
  const results = input.scenarios.slice(0, 4).map((s) =>
    runButterflySimulation({
      cloudId: input.cloudId,
      targetExternalKey: s.targetExternalKey,
      actionType: s.actionType,
      targetTransitionName: s.targetTransitionName,
      nodes: input.nodes,
      edges: input.edges,
      policies: input.policies,
    })
  );

  const rankVerdict = (v: SimulationResult['verdict']) => (v === 'ALLOW' ? 0 : v === 'REVIEW' ? 1 : 2);
  let bestIdx = 0;
  for (let i = 1; i < results.length; i++) {
    const curr = results[i];
    const best = results[bestIdx];
    if (
      rankVerdict(curr.verdict) < rankVerdict(best.verdict) ||
      (rankVerdict(curr.verdict) === rankVerdict(best.verdict) && curr.riskScore < best.riskScore)
    ) {
      bestIdx = i;
    }
  }

  const best = results[bestIdx];
  return {
    scenarios: results,
    recommendedIndex: bestIdx,
    summary: best
      ? `Lowest-risk option: ${best.targetExternalKey} → "${best.targetTransitionName}" (${best.verdict}, risk ${best.riskScore}).`
      : 'No scenarios evaluated.',
  };
}
