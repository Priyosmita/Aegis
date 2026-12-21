// Pure 3-Valued Kleene Policy Engine (TRUE / FALSE / UNKNOWN).
// Critical safety invariant: for MANDATORY policies, UNKNOWN NEVER produces ALLOW (fail-closed).
// Zero @forge/* imports.

import type {
  EdgeType,
  GraphEdge,
  GraphNode,
  KleeneValue,
  LinkedNodePredicate,
  Policy,
  PolicyEvaluationResult,
  PolicyExpr,
} from '../../shared/types';

type PolicyClauseResult = PolicyEvaluationResult['clauses'][number];
import { isEvidenceFresh, traverseSubgraph } from '../graph';

export interface PolicyEvaluationContext {
  targetNode: GraphNode;
  nodes: GraphNode[];
  edges: GraphEdge[];
  grantedApproverRoles?: string[];
  nowMs?: number;
  confluenceVersions?: Record<string, number>;
}

export function kleeneAnd(values: KleeneValue[]): KleeneValue {
  if (values.includes('FALSE')) return 'FALSE';
  if (values.includes('UNKNOWN')) return 'UNKNOWN';
  return 'TRUE';
}

export function kleeneOr(values: KleeneValue[]): KleeneValue {
  if (values.includes('TRUE')) return 'TRUE';
  if (values.includes('UNKNOWN')) return 'UNKNOWN';
  return 'FALSE';
}

export function kleeneNot(value: KleeneValue): KleeneValue {
  if (value === 'TRUE') return 'FALSE';
  if (value === 'FALSE') return 'TRUE';
  return 'UNKNOWN';
}

function getFieldValue(node: GraphNode, field: string): unknown {
  if (field === 'statusName') return node.statusName;
  if (field === 'statusCategory') return node.statusCategory;
  if (field === 'projectKey') return node.projectKey;
  if (field === 'issueType') return node.issueType;
  if (field === 'priority') return node.priority;
  if (field === 'externalKey') return node.externalKey;
  return node.metadata[field];
}

function matchesPredicate(node: GraphNode, pred: LinkedNodePredicate): KleeneValue {
  if (node.provenance.status === 'RESTRICTED' || node.provenance.status === 'MISSING') {
    return 'UNKNOWN';
  }
  if (pred.statusCategoryIn && pred.statusCategoryIn.length > 0) {
    if (!node.statusCategory) return 'UNKNOWN';
    if (!pred.statusCategoryIn.includes(node.statusCategory)) return 'FALSE';
  }
  if (pred.statusNameIn && pred.statusNameIn.length > 0) {
    if (!node.statusName) return 'UNKNOWN';
    if (!pred.statusNameIn.includes(node.statusName)) return 'FALSE';
  }
  if (pred.requiredLabels && pred.requiredLabels.length > 0) {
    const labelSet = new Set(node.labels);
    if (!pred.requiredLabels.every((l) => labelSet.has(l))) return 'FALSE';
  }
  return 'TRUE';
}

function collectLinkedNodes(
  ctx: PolicyEvaluationContext,
  edgeTypes: EdgeType[],
  direction: 'OUTGOING' | 'INCOMING',
  maxDepth = 3,
  filterProjectKeys?: string[],
  filterIssueTypes?: string[]
): GraphNode[] {
  const sub = traverseSubgraph(ctx.nodes, ctx.edges, ctx.targetNode.externalKey, {
    direction,
    maxDepth,
    edgeTypes,
  });
  return sub.nodes.filter((n) => {
    if (n.id === ctx.targetNode.id) return false;
    if (filterProjectKeys && filterProjectKeys.length > 0) {
      if (!n.projectKey || !filterProjectKeys.includes(n.projectKey)) return false;
    }
    if (filterIssueTypes && filterIssueTypes.length > 0) {
      if (!n.issueType || !filterIssueTypes.includes(n.issueType)) return false;
    }
    return true;
  });
}

function evalExpr(expr: PolicyExpr, ctx: PolicyEvaluationContext): { value: KleeneValue; clauses: PolicyClauseResult[] } {
  switch (expr.op) {
    case 'AND': {
      const results = expr.children.map((c) => evalExpr(c, ctx));
      return {
        value: kleeneAnd(results.map((r) => r.value)),
        clauses: results.flatMap((r) => r.clauses),
      };
    }
    case 'OR': {
      const results = expr.children.map((c) => evalExpr(c, ctx));
      return {
        value: kleeneOr(results.map((r) => r.value)),
        clauses: results.flatMap((r) => r.clauses),
      };
    }
    case 'NOT': {
      const inner = evalExpr(expr.child, ctx);
      return { value: kleeneNot(inner.value), clauses: inner.clauses };
    }
    case 'FIELD_EQUALS': {
      const actual = getFieldValue(ctx.targetNode, expr.field);
      const value: KleeneValue = actual === undefined ? 'UNKNOWN' : actual === expr.value ? 'TRUE' : 'FALSE';
      return {
        value,
        clauses: [
          {
            clauseSummary: `SELF.${expr.field} == ${JSON.stringify(expr.value)}`,
            operator: expr.op,
            value,
            reason: `Actual value: ${JSON.stringify(actual)}`,
            affectedNodeKeys: [ctx.targetNode.externalKey],
          },
        ],
      };
    }
    case 'FIELD_IN': {
      const actual = getFieldValue(ctx.targetNode, expr.field);
      const value: KleeneValue =
        actual === undefined ? 'UNKNOWN' : expr.values.includes(actual as string | number) ? 'TRUE' : 'FALSE';
      return {
        value,
        clauses: [
          {
            clauseSummary: `SELF.${expr.field} IN [${expr.values.join(', ')}]`,
            operator: expr.op,
            value,
            reason: `Actual value: ${JSON.stringify(actual)}`,
            affectedNodeKeys: [ctx.targetNode.externalKey],
          },
        ],
      };
    }
    case 'HAS_LABEL': {
      const value: KleeneValue = ctx.targetNode.labels.includes(expr.label) ? 'TRUE' : 'FALSE';
      return {
        value,
        clauses: [
          {
            clauseSummary: `HAS_LABEL(${expr.label})`,
            operator: expr.op,
            value,
            reason: value === 'TRUE' ? `Label "${expr.label}" present.` : `Label "${expr.label}" missing.`,
            affectedNodeKeys: [ctx.targetNode.externalKey],
          },
        ],
      };
    }
    case 'ALL_LINKED_MATCH': {
      const linked = collectLinkedNodes(
        ctx,
        expr.edgeTypes,
        expr.direction,
        expr.maxDepth ?? 3,
        expr.filterProjectKeys,
        expr.filterIssueTypes
      );
      if (linked.length === 0) {
        return {
          value: 'TRUE',
          clauses: [
            {
              clauseSummary: `ALL_LINKED_MATCH(${expr.edgeTypes.join('/')})`,
              operator: expr.op,
              value: 'TRUE',
              reason: 'No matching linked dependencies in scope.',
              affectedNodeKeys: [],
            },
          ],
        };
      }
      const perNode = linked.map((node) => ({ node, val: matchesPredicate(node, expr.predicate) }));
      const agg = kleeneAnd(perNode.map((p) => p.val));
      const failingKeys = perNode.filter((p) => p.val !== 'TRUE').map((p) => p.node.externalKey);
      return {
        value: agg,
        clauses: [
          {
            clauseSummary: `ALL_LINKED_MATCH(${expr.filterProjectKeys?.join(',') ?? '*'}, ${expr.edgeTypes.join('/')})`,
            operator: expr.op,
            value: agg,
            reason:
              agg === 'TRUE'
                ? `All ${linked.length} linked dependency(ies) satisfied.`
                : agg === 'UNKNOWN'
                  ? `Restricted/missing evidence on: ${failingKeys.join(', ')} (fail-closed UNKNOWN).`
                  : `Unsatisfied dependency(ies): ${failingKeys.join(', ')}.`,
            affectedNodeKeys: failingKeys.length > 0 ? failingKeys : linked.map((n) => n.externalKey),
          },
        ],
      };
    }
    case 'MIN_LINKED_COUNT': {
      const linked = collectLinkedNodes(ctx, expr.edgeTypes, expr.direction, 3, expr.filterProjectKeys);
      const matching = expr.predicate
        ? linked.filter((n) => matchesPredicate(n, expr.predicate!) === 'TRUE')
        : linked;
      const hasUnknown = expr.predicate
        ? linked.some((n) => matchesPredicate(n, expr.predicate!) === 'UNKNOWN')
        : false;
      const value: KleeneValue =
        matching.length >= expr.minCount ? 'TRUE' : hasUnknown ? 'UNKNOWN' : 'FALSE';
      return {
        value,
        clauses: [
          {
            clauseSummary: `MIN_LINKED_COUNT >= ${expr.minCount}`,
            operator: expr.op,
            value,
            reason: `Matched ${matching.length} of ${expr.minCount} required.`,
            affectedNodeKeys: matching.map((n) => n.externalKey),
          },
        ],
      };
    }
    case 'REQUIRES_INDEPENDENT_APPROVAL': {
      const granted = new Set(ctx.grantedApproverRoles ?? []);
      const satisfied = expr.roles.filter((r) => granted.has(r)).length >= expr.minApprovers;
      const value: KleeneValue = satisfied ? 'TRUE' : 'FALSE';
      return {
        value,
        clauses: [
          {
            clauseSummary: `REQUIRES_INDEPENDENT_APPROVAL(${expr.roles.join(',')}, min=${expr.minApprovers})`,
            operator: expr.op,
            value,
            reason: satisfied
              ? 'Independent reviewer approval satisfied.'
              : `Requires independent approval from: ${expr.roles.join(', ')}.`,
            affectedNodeKeys: [ctx.targetNode.externalKey],
          },
        ],
      };
    }
    case 'CONFLUENCE_POLICY_CURRENT': {
      const live = ctx.confluenceVersions?.[expr.pageId];
      const value: KleeneValue =
        live === undefined ? 'UNKNOWN' : live === expr.expectedVersion ? 'TRUE' : 'FALSE';
      return {
        value,
        clauses: [
          {
            clauseSummary: `CONFLUENCE_POLICY_CURRENT(${expr.pageId} == v${expr.expectedVersion})`,
            operator: expr.op,
            value,
            reason:
              live === undefined
                ? `Confluence page ${expr.pageId} version unavailable (UNKNOWN).`
                : `Expected v${expr.expectedVersion}, live v${live}.`,
            affectedNodeKeys: [ctx.targetNode.externalKey],
          },
        ],
      };
    }
    case 'EVIDENCE_FRESH_WITHIN': {
      const fresh = isEvidenceFresh(ctx.targetNode, expr.maxAgeMinutes, ctx.nowMs);
      const value: KleeneValue = fresh ? 'TRUE' : 'UNKNOWN';
      return {
        value,
        clauses: [
          {
            clauseSummary: `EVIDENCE_FRESH_WITHIN(${expr.maxAgeMinutes}m)`,
            operator: expr.op,
            value,
            reason: fresh
              ? `Evidence fetched within ${expr.maxAgeMinutes} minutes.`
              : `Evidence older than ${expr.maxAgeMinutes} minutes (stale → UNKNOWN).`,
            affectedNodeKeys: [ctx.targetNode.externalKey],
          },
        ],
      };
    }
  }
}

export function policyAppliesToAction(
  policy: Policy,
  targetNode: GraphNode,
  actionType: string,
  targetStatus?: string
): boolean {
  if (policy.lifecycleStatus !== 'PUBLISHED') return false;
  if (
    policy.scope.projectKeys.length > 0 &&
    (!targetNode.projectKey || !policy.scope.projectKeys.includes(targetNode.projectKey))
  ) {
    return false;
  }
  if (
    policy.scope.issueTypes.length > 0 &&
    (!targetNode.issueType || !policy.scope.issueTypes.includes(targetNode.issueType))
  ) {
    return false;
  }
  if (policy.scope.actionTypes.length > 0 && !policy.scope.actionTypes.includes(actionType as never)) {
    return false;
  }
  if (targetStatus && policy.scope.targetStatuses.length > 0) {
    if (!policy.scope.targetStatuses.includes(targetStatus)) return false;
  }
  return true;
}

export function evaluatePolicy(policy: Policy, ctx: PolicyEvaluationContext): PolicyEvaluationResult {
  const evaluated = evalExpr(policy.ast, ctx);
  let verdictContribution: PolicyEvaluationResult['verdictContribution'] = 'ALLOW';

  if (evaluated.value === 'FALSE') {
    verdictContribution =
      policy.ast.op === 'REQUIRES_INDEPENDENT_APPROVAL'
        ? 'REVIEW'
        : policy.enforcement === 'MANDATORY'
          ? policy.onFailure
          : 'REVIEW';
  } else if (evaluated.value === 'UNKNOWN') {
    // Fail-closed invariant: MANDATORY UNKNOWN can NEVER produce ALLOW.
    if (policy.enforcement === 'MANDATORY') {
      verdictContribution = policy.onUnknown;
    } else {
      verdictContribution = 'REVIEW';
    }
  }

  return {
    policyId: policy.id,
    policySlug: policy.slug,
    policyName: policy.name,
    policyVersion: policy.currentVersion,
    enforcement: policy.enforcement,
    value: evaluated.value,
    verdictContribution,
    clauses: evaluated.clauses,
    summary:
      evaluated.clauses.find((c) => c.value !== 'TRUE')?.reason ??
      evaluated.clauses[0]?.reason ??
      'Policy satisfied.',
  };
}
