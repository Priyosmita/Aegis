import React, { useEffect, useState } from 'react';
import { Activity, AlertTriangle, ArrowRight, CheckCircle2, Play, Zap } from 'lucide-react';
import type { ActionType, GraphNode, SimulationResult, SubgraphView } from '@shared/types';
import { GraphCanvas } from '@/components/GraphCanvas';
import {
  FingerprintChip,
  KleeneBadge,
  PrimaryButton,
  SectionCard,
  SeverityBadge,
  VerdictPill,
} from '@/components/Primitives';

export function SimulationLabPage({
  subgraph,
  initialIssueKey = 'REL-101',
  onRunSimulation,
  onPromoteToGateway,
}: {
  subgraph: SubgraphView;
  initialIssueKey?: string;
  onRunSimulation: (key: string, actionType: ActionType, transition: string) => SimulationResult;
  onPromoteToGateway: (key: string, actionType: ActionType, transition: string) => void;
}) {
  const selectableNodes = subgraph.nodes.filter((n) => n.provenance.status !== 'RESTRICTED');
  const [targetKey, setTargetKey] = useState(initialIssueKey);
  const [actionType, setActionType] = useState<ActionType>('JIRA_TRANSITION_ISSUE');
  const [transition, setTransition] = useState('Approved');
  const [compareMode, setCompareMode] = useState(false);

  const [result, setResult] = useState<SimulationResult>(() =>
    onRunSimulation(initialIssueKey, 'JIRA_TRANSITION_ISSUE', 'Approved')
  );
  const [altResult, setAltResult] = useState<SimulationResult | null>(null);

  useEffect(() => {
    setTargetKey(initialIssueKey);
    setResult(onRunSimulation(initialIssueKey, actionType, transition));
  }, [initialIssueKey, subgraph]);

  const handleSimulate = () => {
    const primary = onRunSimulation(targetKey, actionType, transition);
    setResult(primary);
    if (compareMode) {
      setAltResult(onRunSimulation('INC-77', 'JIRA_CLOSE_INCIDENT', 'Closed'));
    } else {
      setAltResult(null);
    }
  };

  const impactedKeys = Array.from(
    new Set([
      ...result.indirectEffects.map((i) => i.targetExternalKey),
      ...result.missingEvidence.map((m) => m.nodeKey),
    ])
  );

  return (
    <div className="space-y-4">
      {/* Simulation Control Bar */}
      <div
        className="flex flex-wrap items-end justify-between gap-3 rounded-md p-3.5"
        style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-[10.5px] uppercase tracking-wider font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
              Target Work Item
            </label>
            <select
              value={targetKey}
              onChange={(e) => setTargetKey(e.target.value)}
              className="rounded px-2.5 py-1.5 text-[12px] font-mono-tabular"
              style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
            >
              {selectableNodes.map((n: GraphNode) => (
                <option key={n.id} value={n.externalKey}>
                  {n.externalKey} — {n.title.slice(0, 36)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10.5px] uppercase tracking-wider font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
              Action Type
            </label>
            <select
              value={actionType}
              onChange={(e) => setActionType(e.target.value as ActionType)}
              className="rounded px-2.5 py-1.5 text-[12px] font-mono-tabular"
              style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
            >
              <option value="JIRA_TRANSITION_ISSUE">JIRA_TRANSITION_ISSUE</option>
              <option value="JIRA_APPROVE_RELEASE">JIRA_APPROVE_RELEASE</option>
              <option value="JIRA_CLOSE_INCIDENT">JIRA_CLOSE_INCIDENT</option>
            </select>
          </div>

          <div>
            <label className="block text-[10.5px] uppercase tracking-wider font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
              Target Status
            </label>
            <select
              value={transition}
              onChange={(e) => setTransition(e.target.value)}
              className="rounded px-2.5 py-1.5 text-[12px] font-mono-tabular"
              style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
            >
              <option value="Approved">Approved</option>
              <option value="Released">Released</option>
              <option value="Closed">Closed</option>
              <option value="Done">Done</option>
            </select>
          </div>

          <label className="inline-flex items-center gap-1.5 pb-1.5 text-[11.5px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
            <input
              type="checkbox"
              checked={compareMode}
              onChange={(e) => setCompareMode(e.target.checked)}
            />
            Compare Scenario B (INC-77)
          </label>
        </div>

        <div className="flex items-center gap-2">
          <PrimaryButton variant="secondary" onClick={handleSimulate}>
            <Play className="h-3.5 w-3.5" />
            Run Butterfly (Zero-Mutation)
          </PrimaryButton>
          <PrimaryButton variant="primary" onClick={() => onPromoteToGateway(targetKey, actionType, transition)}>
            <Zap className="h-3.5 w-3.5" />
            Submit to Action Gateway
          </PrimaryButton>
        </div>
      </div>

      {/* Verdict Summary Strip */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-md px-4 py-3"
        style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
      >
        <div className="flex items-center gap-3">
          <VerdictPill verdict={result.verdict} />
          <span className="font-mono-tabular text-[12.5px] font-semibold">
            {result.directEffects[0]?.externalKey}: {result.directEffects[0]?.beforeValue} → {result.directEffects[0]?.afterValue}
          </span>
          <span className="text-[11.5px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
            Deterministic Risk: <strong style={{ color: 'var(--text-primary)' }}>{result.riskScore}/100</strong>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <FingerprintChip label="Evidence FP" hash={result.evidenceFingerprint} />
          <span className="text-[11px] font-mono-tabular" style={{ color: 'var(--sem-allow-fg)' }}>
            0 live mutations
          </span>
        </div>
      </div>

      {/* Split Impact Graph + Policy/Remediation Analysis */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <SectionCard title="Counterfactual Blast-Radius Graph" subtitle="Impacted dependencies and broken commitments highlighted in red.">
            <GraphCanvas
              nodes={subgraph.nodes}
              edges={subgraph.edges}
              impactedKeys={impactedKeys}
              highlightedKeys={[targetKey]}
              height={360}
            />
          </SectionCard>

          {result.indirectEffects.length > 0 && (
            <SectionCard title="Explainable Cross-Project Impact Paths">
              <div className="space-y-2">
                {result.indirectEffects.map((imp, i) => (
                  <div
                    key={i}
                    className="rounded p-2.5 text-[12px]"
                    style={{ backgroundColor: 'var(--sem-block-bg)', border: '1px solid var(--sem-block-border)' }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tabular font-semibold">{imp.impactKind}</span>
                      <SeverityBadge severity={imp.severity} />
                    </div>
                    <p className="mt-1 text-[11.5px]">{imp.explanation}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1 font-mono-tabular text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      {imp.impactPath.map((hop, idx) => (
                        <span key={idx} className="inline-flex items-center gap-1">
                          <span>{hop.fromKey}</span>
                          <ArrowRight className="h-3 w-3" />
                          <span className="opacity-75">[{hop.edgeType}]</span>
                          <ArrowRight className="h-3 w-3" />
                          <span>{hop.toKey}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </SectionCard>
          )}
        </div>

        <div className="lg:col-span-5 space-y-4">
          {/* Kleene 3-Valued Policy Breakdown */}
          <SectionCard title="3-Valued Policy Evaluation (Kleene Logic)" subtitle="TRUE / FALSE / UNKNOWN — missing or restricted evidence fails closed.">
            <div className="space-y-2.5">
              {result.policyResults.map((pr) => (
                <div
                  key={pr.policyId}
                  className="rounded p-2.5 space-y-1.5"
                  style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-[11.5px] font-semibold">
                      {pr.policySlug} <span style={{ color: 'var(--text-muted)' }}>v{pr.policyVersion}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <KleeneBadge value={pr.value} />
                      <VerdictPill verdict={pr.verdictContribution} />
                    </div>
                  </div>
                  <p className="text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
                    {pr.summary}
                  </p>
                  {pr.clauses.map((cl, idx) => (
                    <div key={idx} className="text-[11px] font-mono-tabular pl-2" style={{ borderLeft: '2px solid var(--border-strong)', color: 'var(--text-muted)' }}>
                      {cl.clauseSummary} → <strong>{cl.value}</strong>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </SectionCard>

          {/* Deterministic Remediation Planner */}
          <SectionCard title="Deterministic Remediation Plan" subtitle={result.remediationPlan.summary}>
            {result.remediationPlan.paths.map((path) => (
              <div key={path.pathId} className="space-y-2">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="font-semibold">{path.title}</span>
                  <span className="font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
                    Weight: {path.totalWeight}
                  </span>
                </div>
                <ol className="space-y-2">
                  {path.steps.map((step) => (
                    <li
                      key={step.order}
                      className="rounded p-2.5 text-[11.5px]"
                      style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tabular font-semibold" style={{ color: 'var(--accent)' }}>
                          Step {step.order} · {step.stepType}
                        </span>
                        <span className="font-mono-tabular text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                          {step.blockingPolicyId}
                        </span>
                      </div>
                      <p className="mt-1">{step.description}</p>
                      <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        Owner(s): {step.responsibleOwners.join(', ')} · Verify: <code className="font-mono-tabular">{step.verifiableCondition}</code>
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </SectionCard>
        </div>
      </div>

      {/* P1 Side-by-Side Scenario Comparison */}
      {altResult && (
        <SectionCard title="Side-by-Side Scenario Comparison (P1)" subtitle="Deterministic comparison of Scenario A vs Scenario B">
          <div className="grid gap-4 md:grid-cols-2">
            {[
              { label: 'Scenario A', sim: result },
              { label: 'Scenario B', sim: altResult },
            ].map(({ label, sim }) => (
              <div
                key={label}
                className="rounded p-3 space-y-2"
                style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[12px]">
                    {label}: <code className="font-mono-tabular">{sim.targetExternalKey} → {sim.targetTransitionName}</code>
                  </span>
                  <VerdictPill verdict={sim.verdict} />
                </div>
                <div className="text-[11.5px] font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
                  Risk Score: {sim.riskScore}/100 · Failed/Unknown Policies:{' '}
                  {sim.policyResults.filter((p) => p.value !== 'TRUE').length}
                </div>
                <FingerprintChip hash={sim.evidenceFingerprint} />
              </div>
            ))}
          </div>
        </SectionCard>
      )}
    </div>
  );
}
