import React, { useMemo } from 'react';
import { ArrowRight, CopyPlus } from 'lucide-react';
import { AirlockGateIcon } from '@/components/Icons';
import type { ActionType, GraphNode, SimulationResult, SubgraphView } from '@shared/types';
import type { PerTabViewState } from '@/hooks/useWorkspaceTabs';
import { GraphCanvas } from '@/components/GraphCanvas';
import {
  FingerprintChip,
  KleeneBadge,
  PillSelect,
  PrimaryButton,
  SectionCard,
  SeverityBadge,
  VerdictPill,
} from '@/components/Primitives';

export function SimulationLabPage({
  subgraph,
  tabState,
  onUpdateTabState,
  onRunSimulation,
  onPromoteToGateway,
  onCloneToNewTab,
}: {
  subgraph: SubgraphView;
  tabState: PerTabViewState;
  onUpdateTabState: (patch: Partial<PerTabViewState>, newTitle?: string) => void;
  onRunSimulation: (key: string, actionType: ActionType, transition: string) => SimulationResult;
  onPromoteToGateway: (key: string, actionType: ActionType, transition: string) => void;
  onCloneToNewTab: (issueKey: string) => void;
}) {
  const selectableNodes = subgraph.nodes.filter((n) => n.provenance.status !== 'RESTRICTED');
  const targetKey = tabState.targetKey ?? 'REL-101';
  const actionType = tabState.actionType ?? 'JIRA_TRANSITION_ISSUE';
  const transition = tabState.transition ?? 'Approved';
  const compareMode = Boolean(tabState.compareMode);

  const result = useMemo(
    () => onRunSimulation(targetKey, actionType, transition),
    [targetKey, actionType, transition, subgraph, onRunSimulation]
  );

  const altResult = useMemo(
    () => (compareMode ? onRunSimulation(targetKey === 'INC-77' ? 'REL-101' : 'INC-77', 'JIRA_CLOSE_INCIDENT', 'Closed') : null),
    [compareMode, targetKey, subgraph, onRunSimulation]
  );

  const impactedKeys = Array.from(
    new Set([
      ...result.indirectEffects.map((i) => i.targetExternalKey),
      ...result.missingEvidence.map((m) => m.nodeKey),
    ])
  );

  return (
    <div className="space-y-4">
      {/* Mobile-Responsive Simulation Workbench Controls */}
      <div className="bento-card flex flex-col lg:flex-row lg:items-end justify-between gap-4 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end gap-3 flex-1 min-w-0">
          <div className="min-w-0">
            <label className="block text-[10.5px] uppercase tracking-wider font-semibold mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Target Work Item
            </label>
            <PillSelect
              className="w-full"
              value={targetKey}
              onChange={(e) => {
                const nextKey = e.target.value;
                onUpdateTabState({ targetKey: nextKey }, `Butterfly · ${nextKey}`);
              }}
            >
              {selectableNodes.map((n: GraphNode) => (
                <option key={n.id} value={n.externalKey}>
                  {n.externalKey} — {n.title.slice(0, 28)}
                </option>
              ))}
            </PillSelect>
          </div>

          <div className="min-w-0">
            <label className="block text-[10.5px] uppercase tracking-wider font-semibold mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Action Type
            </label>
            <PillSelect
              className="w-full"
              value={actionType}
              onChange={(e) => onUpdateTabState({ actionType: e.target.value as ActionType })}
            >
              <option value="JIRA_TRANSITION_ISSUE">JIRA_TRANSITION_ISSUE</option>
              <option value="JIRA_APPROVE_RELEASE">JIRA_APPROVE_RELEASE</option>
              <option value="JIRA_CLOSE_INCIDENT">JIRA_CLOSE_INCIDENT</option>
            </PillSelect>
          </div>

          <div className="min-w-0">
            <label className="block text-[10.5px] uppercase tracking-wider font-semibold mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Hypothetical Status
            </label>
            <PillSelect
              className="w-full"
              value={transition}
              onChange={(e) => onUpdateTabState({ transition: e.target.value })}
            >
              <option value="Approved">Approved</option>
              <option value="Released">Released</option>
              <option value="Closed">Closed</option>
              <option value="Done">Done</option>
            </PillSelect>
          </div>

          <label
            className="inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 text-[11.5px] cursor-pointer self-end"
            style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}
          >
            <input
              type="checkbox"
              checked={compareMode}
              onChange={(e) => onUpdateTabState({ compareMode: e.target.checked })}
            />
            Compare Scenario B
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <PrimaryButton
            variant="secondary"
            size="sm"
            className="flex-1 sm:flex-initial"
            onClick={() => onCloneToNewTab(targetKey === 'REL-101' ? 'INC-77' : 'REL-101')}
            title="Spawn a parallel Butterfly tab to multitask without losing this tab's state"
          >
            <CopyPlus className="h-3.5 w-3.5" />
            Parallel Sim Tab
          </PrimaryButton>
          <PrimaryButton
            variant="primary"
            className="flex-1 sm:flex-initial"
            onClick={() => onPromoteToGateway(targetKey, actionType, transition)}
          >
            <AirlockGateIcon className="h-3.5 w-3.5" />
            Submit to Gateway
          </PrimaryButton>
        </div>
      </div>

      {/* Verdict Summary Pill Banner */}
      <div className="bento-card flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <VerdictPill verdict={result.verdict} />
          <span className="font-mono-tabular text-[12.5px] sm:text-[13px] font-semibold">
            {result.directEffects[0]?.externalKey}: {result.directEffects[0]?.beforeValue} → {result.directEffects[0]?.afterValue}
          </span>
          <span
            className="rounded-full px-3 py-0.5 text-[11px] font-mono-tabular"
            style={{ backgroundColor: 'var(--bg-inset)', color: 'var(--text-secondary)' }}
          >
            Risk: <strong style={{ color: 'var(--text-primary)' }}>{result.riskScore}/100</strong>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FingerprintChip label="Evidence FP" hash={result.evidenceFingerprint} />
          <span className="rounded-full px-2.5 py-0.5 text-[10.5px] font-mono-tabular" style={{ backgroundColor: 'var(--sem-allow-bg)', color: 'var(--sem-allow-fg)' }}>
            0 Live Mutations
          </span>
        </div>
      </div>

      {/* Split Studio Graph + Kleene Policies & Remediation */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4 min-w-0">
          <SectionCard title="Counterfactual Blast-Radius Studio" subtitle="Zero-mutation overlay highlighting violated cross-project dependencies.">
            <GraphCanvas
              nodes={subgraph.nodes}
              edges={subgraph.edges}
              impactedKeys={impactedKeys}
              highlightedKeys={[targetKey]}
              onQuickSimulate={(key) => onCloneToNewTab(key)}
              height={390}
            />
          </SectionCard>

          {result.indirectEffects.length > 0 && (
            <SectionCard title="Explainable Cross-Project Impact Paths" ambientTone="coral">
              <div className="space-y-2.5">
                {result.indirectEffects.map((imp, i) => (
                  <div
                    key={i}
                    className="rounded-2xl p-3.5 text-[12px]"
                    style={{ backgroundColor: 'var(--sem-block-bg)', border: '1px solid var(--sem-block-border)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tabular font-semibold">{imp.impactKind}</span>
                      <SeverityBadge severity={imp.severity} />
                    </div>
                    <p className="mt-1 text-[11.5px]">{imp.explanation}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono-tabular text-[10.5px]" style={{ color: 'var(--text-secondary)' }}>
                      {imp.impactPath.map((hop, idx) => (
                        <span key={idx} className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5" style={{ backgroundColor: 'var(--bg-inset)' }}>
                          <span>{hop.fromKey}</span>
                          <ArrowRight className="h-3 w-3" />
                          <span className="opacity-75">{hop.edgeType}</span>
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

        <div className="lg:col-span-5 space-y-4 min-w-0">
          <SectionCard title="3-Valued Kleene Policy Breakdown" subtitle="TRUE / FALSE / UNKNOWN — missing or restricted evidence fails closed.">
            <div className="space-y-2.5">
              {result.policyResults.map((pr) => (
                <div
                  key={pr.policyId}
                  className="rounded-2xl p-3.5 space-y-2"
                  style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-subtle)' }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-tabular text-[12px] font-semibold">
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
                    <div key={idx} className="break-words rounded-xl px-2.5 py-1.5 text-[10.5px] font-mono-tabular" style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-muted)' }}>
                      {cl.clauseSummary} → <strong style={{ color: 'var(--text-primary)' }}>{cl.value}</strong>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Deterministic Remediation Plan" subtitle={result.remediationPlan.summary} ambientTone="lavender">
            {result.remediationPlan.paths.map((path) => (
              <div key={path.pathId} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-semibold">{path.title}</span>
                  <span className="rounded-full px-2.5 py-0.5 font-mono-tabular text-[10.5px] shrink-0" style={{ backgroundColor: 'var(--bg-inset)', color: 'var(--text-muted)' }}>
                    Weight: {path.totalWeight}
                  </span>
                </div>
                <ol className="space-y-2">
                  {path.steps.map((step) => (
                    <li
                      key={step.order}
                      className="rounded-2xl p-3 text-[11.5px]"
                      style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-subtle)' }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="font-mono-tabular font-semibold" style={{ color: 'var(--accent)' }}>
                          Step {step.order} · {step.stepType}
                        </span>
                        <span className="font-mono-tabular text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                          {step.blockingPolicyId}
                        </span>
                      </div>
                      <p className="mt-1">{step.description}</p>
                      <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        Owner: {step.responsibleOwners.join(', ')}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </SectionCard>
        </div>
      </div>

      {altResult && (
        <SectionCard title="Side-by-Side Scenario Comparison">
          <div className="grid gap-4 md:grid-cols-2">
            {[
              { label: 'Scenario A (Active Tab)', sim: result },
              { label: 'Scenario B (Comparison)', sim: altResult },
            ].map(({ label, sim }) => (
              <div
                key={label}
                className="rounded-2xl p-4 space-y-2.5"
                style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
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
