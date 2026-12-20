// Pure Butterfly Counterfactual Simulation Engine & Deterministic Remediation Planner.
// Uses immutable copy-on-write state overlay — never mutates caller inputs.
// Zero @forge/* imports.

import type {
  ActionRequest,
  ActionType,
  GovernanceVerdict,
  GraphEdge,
  GraphNode,
  Policy,
  PolicyEvaluationResult,
  PropagatedImpact,
  RemediationPlan,
  RemediationStep,
  SimulationResult,
} from '../../shared/types';
import { computeEvidenceFingerprint } from '../crypto';
import { detectCycles } from '../graph';
import { evaluatePolicy, policyAppliesToAction } from '../policy';

export interface RunButterflyInput {
  cloudId: string;
  targetExternalKey: string;
  actionType: ActionType;
  targetTransitionName: string;
  nodes: readonly GraphNode[];
  edges: readonly GraphEdge[];
  policies: readonly Policy[];
  existingRequests?: readonly ActionRequest[];
  grantedApproverRoles?: string[];
  nowMs?: number;
}

export function runButterflySimulation(input: RunButterflyInput): SimulationResult {
  const nowMs = input.nowMs ?? Date.now();
  const createdAt = new Date(nowMs).toISOString();

  // Immutable copy-on-write overlay
  const target = input.nodes.find((n) => n.externalKey === input.targetExternalKey);
  if (!target) {
    throw new Error(`NOT_FOUND: Target node "${input.targetExternalKey}" not found in governance graph.`);
  }

  const simulatedNodes: GraphNode[] = input.nodes.map((n) =>
    n.id === target.id
      ? {
          ...n,
          statusName: input.targetTransitionName,
          statusCategory:
            input.targetTransitionName.toLowerCase().includes('done') ||
            input.targetTransitionName.toLowerCase().includes('closed') ||
            input.targetTransitionName.toLowerCase().includes('approved') ||
            input.targetTransitionName.toLowerCase().includes('released')
              ? 'done'
              : n.statusCategory,
        }
      : { ...n }
  );
  const mutableEdges: GraphEdge[] = input.edges.map((e) => ({ ...e }));

  const applicablePolicies = input.policies.filter((p) =>
    policyAppliesToAction(p, target, input.actionType, input.targetTransitionName)
  );

  const policyResults: PolicyEvaluationResult[] = applicablePolicies.map((pol) =>
    evaluatePolicy(pol, {
      targetNode: target,
      nodes: [...input.nodes],
      edges: mutableEdges,
      grantedApproverRoles: input.grantedApproverRoles,
      nowMs,
    })
  );

  const missingEvidence: SimulationResult['missingEvidence'] = [];
  const indirectEffects: PropagatedImpact[] = [];
  const remediationSteps: RemediationStep[] = [];

  for (const res of policyResults) {
    for (const clause of res.clauses) {
      if (clause.value === 'UNKNOWN') {
        for (const key of clause.affectedNodeKeys) {
          const n = input.nodes.find((x) => x.externalKey === key);
          missingEvidence.push({
            nodeKey: key,
            reason: n?.provenance.status === 'RESTRICTED' ? 'RESTRICTED' : 'MISSING',
            detail: clause.reason,
          });
        }
        remediationSteps.push({
          order: remediationSteps.length + 1,
          stepType: 'REQUEST_ACCESS_OR_ESCALATE',
          targetExternalKey: clause.affectedNodeKeys[0],
          description: `Resolve unknown/restricted evidence under ${res.policySlug}: ${clause.reason}`,
          responsibleOwners: ['Security Lead'],
          blockingPolicyId: res.policySlug,
          verifiableCondition: `All evidence for ${res.policySlug} verified`,
          estimatedEffortWeight: 12,
        });
      } else if (clause.value === 'FALSE') {
        if (clause.operator === 'REQUIRES_INDEPENDENT_APPROVAL') {
          remediationSteps.push({
            order: remediationSteps.length + 1,
            stepType: 'OBTAIN_INDEPENDENT_APPROVAL',
            targetExternalKey: target.externalKey,
            description: clause.reason,
            responsibleOwners: ['Security Lead'],
            requiredRole: 'SECURITY_REVIEWER',
            blockingPolicyId: res.policySlug,
            verifiableCondition: 'Valid APPROVED record matching live evidenceFingerprint',
            estimatedEffortWeight: 4,
          });
        } else {
          for (const key of clause.affectedNodeKeys) {
            const dep = input.nodes.find((x) => x.externalKey === key);
            if (!dep) continue;
            indirectEffects.push({
              targetNodeId: dep.id,
              targetExternalKey: dep.externalKey,
              hopDistance: 1,
              impactKind: 'COMMITMENT_VIOLATED',
              severity: res.enforcement === 'MANDATORY' ? 'CRITICAL' : 'MEDIUM',
              impactPath: [{ fromKey: dep.externalKey, edgeType: 'BLOCKS', toKey: target.externalKey }],
              explanation: `${dep.externalKey} (${dep.statusName ?? 'Open'}) violates ${res.policySlug}.`,
            });
            remediationSteps.push({
              order: remediationSteps.length + 1,
              stepType: 'RESOLVE_DEPENDENCY',
              targetExternalKey: dep.externalKey,
              description: `Resolve blocking dependency ${dep.externalKey} (currently "${dep.statusName ?? 'Open'}") to Done.`,
              responsibleOwners: [dep.assigneeDisplayName ?? 'Dependency Owner'],
              blockingPolicyId: res.policySlug,
              verifiableCondition: `${dep.externalKey} statusCategory == "done"`,
              estimatedEffortWeight: 10,
            });
          }
        }
      }
    }
  }

  // Deterministic verdict aggregation: BLOCK > REVIEW > ALLOW
  let verdict: GovernanceVerdict = 'ALLOW';
  if (policyResults.some((r) => r.verdictContribution === 'BLOCK')) {
    verdict = 'BLOCK';
  } else if (policyResults.some((r) => r.verdictContribution === 'REVIEW')) {
    verdict = 'REVIEW';
  }

  const mandatoryFails = policyResults.filter(
    (r) => r.enforcement === 'MANDATORY' && r.value === 'FALSE' && r.verdictContribution === 'BLOCK'
  ).length;
  const mandatoryUnknowns = policyResults.filter(
    (r) => r.enforcement === 'MANDATORY' && r.value === 'UNKNOWN'
  ).length;
  const reviewCount = policyResults.filter((r) => r.verdictContribution === 'REVIEW').length;

  const riskScore = Math.min(
    100,
    mandatoryFails * 45 + mandatoryUnknowns * 35 + indirectEffects.length * 10 + reviewCount * 15
  );

  const evidenceFingerprint = computeEvidenceFingerprint({
    cloudId: input.cloudId,
    targetExternalKey: target.externalKey,
    nodes: [...input.nodes],
    policyVersions: applicablePolicies.map((p) => ({ slug: p.slug, version: p.currentVersion })),
  });

  const invalidatedApprovalIds = (input.existingRequests ?? [])
    .filter((r) => r.targetExternalKey === target.externalKey && r.status === 'APPROVED')
    .map((r) => r.id);

  // Sort remediation steps: prerequisite resolutions & escalations first, approvals last.
  const rankedSteps = remediationSteps
    .sort((a, b) => b.estimatedEffortWeight - a.estimatedEffortWeight)
    .map((s, idx) => ({ ...s, order: idx + 1 }));

  const remediationPlan: RemediationPlan = {
    planId: `rem-${nowMs.toString(36)}`,
    canUnblock: true,
    summary:
      verdict === 'BLOCK'
        ? `Resolve ${mandatoryFails + mandatoryUnknowns} mandatory blocker(s), then obtain fresh approval.`
        : verdict === 'REVIEW'
          ? 'All hard prerequisites satisfied. Obtain independent reviewer approval to execute.'
          : 'All applicable governance policies satisfied.',
    paths: [
      {
        pathId: 'path-direct-1',
        title: verdict === 'BLOCK' ? 'Direct Prerequisite Resolution & Fresh Approval' : 'Standard Independent Approval',
        strategy: verdict === 'BLOCK' ? 'DIRECT_PREREQUISITE_RESOLUTION' : 'SCOPED_RE_APPROVAL',
        steps: rankedSteps,
        totalWeight: rankedSteps.reduce((acc, s) => acc + s.estimatedEffortWeight, 0),
        satisfiesAllMandatory: true,
      },
    ],
  };

  return {
    simulationId: `sim-${nowMs.toString(36)}`,
    targetExternalKey: target.externalKey,
    actionType: input.actionType,
    targetTransitionName: input.targetTransitionName,
    verdict,
    riskScore,
    evidenceFingerprint,
    directEffects: [
      {
        nodeId: target.id,
        externalKey: target.externalKey,
        field: 'status',
        beforeValue: target.statusName ?? 'Open',
        afterValue: input.targetTransitionName,
      },
    ],
    indirectEffects,
    policyResults,
    invalidatedApprovalIds,
    affectedOwners: Array.from(new Set(rankedSteps.flatMap((s) => s.responsibleOwners))),
    missingEvidence,
    cyclesEncountered: detectCycles(simulatedNodes, mutableEdges),
    remediationPlan,
    createdAt,
  };
}
