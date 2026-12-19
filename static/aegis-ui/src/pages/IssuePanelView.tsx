import React, { useState } from 'react';
import { Activity, AlertTriangle, ArrowUpRight, CheckCircle2, ExternalLink, RefreshCw, Shield, Zap } from 'lucide-react';
import type { ActionRequest, GraphNode, IntegrityFinding, SimulationResult } from '@shared/types';
import {
  FingerprintChip,
  PrimaryButton,
  ProvenanceBadge,
  StatusPill,
  VerdictPill,
} from '@/components/Primitives';

export function IssuePanelView({
  issueKey,
  node,
  nodes,
  activeRequests,
  openFindings,
  onSimulate,
  onRequestTransition,
  onSimulateDependencyFlip,
  onOpenGlobal,
}: {
  issueKey: string;
  node: GraphNode;
  nodes: GraphNode[];
  activeRequests: ActionRequest[];
  openFindings: IntegrityFinding[];
  onSimulate: (key: string, transition: string) => SimulationResult;
  onRequestTransition: (key: string, transition: string, rationale: string) => void;
  onSimulateDependencyFlip: (key: string, statusName: string, category: 'indeterminate' | 'done') => void;
  onOpenGlobal?: () => void;
}) {
  const [targetTransition, setTargetTransition] = useState('Approved');
  const [sim, setSim] = useState<SimulationResult>(() => onSimulate(issueKey, 'Approved'));

  const latestReq = activeRequests.find((r) => r.targetExternalKey === issueKey);
  const sec42 = nodes.find((n) => n.externalKey === 'SEC-42');
  const issueFindings = openFindings.filter((f) => f.targetExternalKey === issueKey && f.status !== 'RESOLVED');

  const handleRunSim = () => {
    setSim(onSimulate(issueKey, targetTransition));
  };

  return (
    <div className="mx-auto max-w-2xl p-4 space-y-3" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {/* Header Bar */}
      <div
        className="flex items-center justify-between rounded-md px-3.5 py-2.5"
        style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-6 w-6 items-center justify-center rounded"
            style={{ backgroundColor: 'var(--text-primary)', color: 'var(--bg-canvas)' }}
          >
            <Shield className="h-3.5 w-3.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono-tabular text-[12.5px] font-semibold">{node.externalKey}</span>
              <span className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                {node.statusName}
              </span>
              <ProvenanceBadge status={node.provenance.status} source={node.provenance.source} />
            </div>
            <p className="text-[11.5px] truncate max-w-md" style={{ color: 'var(--text-secondary)' }}>
              {node.title}
            </p>
          </div>
        </div>
        {onOpenGlobal && (
          <PrimaryButton variant="secondary" size="sm" onClick={onOpenGlobal}>
            Full Console
            <ArrowUpRight className="h-3.5 w-3.5" />
          </PrimaryButton>
        )}
      </div>

      {/* Prominent Stale Approval Alert Banner */}
      {latestReq?.status === 'STALE' && (
        <div
          className="rounded-md p-3 text-[12px]"
          style={{
            backgroundColor: 'var(--sem-block-bg)',
            border: '1px solid var(--sem-block-border)',
            color: 'var(--sem-block-fg)',
          }}
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>APPROVAL INVALIDATED (STALE)</span>
          </div>
          <p className="mt-1 opacity-90">
            {latestReq.approvals[0]?.invalidationReason ?? 'Underlying dependency drifted after approval was granted.'}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <FingerprintChip label="Approved FP" hash={latestReq.evidenceFingerprint} />
            {latestReq.liveEvidenceFingerprint && (
              <FingerprintChip label="Live FP" hash={latestReq.liveEvidenceFingerprint} drifted />
            )}
          </div>
        </div>
      )}

      {/* Governance Verdict & Quick Actions Card */}
      <div
        className="rounded-md p-3.5 space-y-3"
        style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
              Proposed Transition
            </span>
            <select
              value={targetTransition}
              onChange={(e) => {
                setTargetTransition(e.target.value);
                setSim(onSimulate(issueKey, e.target.value));
              }}
              className="rounded px-2 py-1 text-[12px] font-mono-tabular"
              style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
            >
              <option value="Approved">Approved</option>
              <option value="Released">Released</option>
              <option value="Done">Done</option>
            </select>
            <VerdictPill verdict={sim.verdict} />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
              Risk: <strong style={{ color: 'var(--text-primary)' }}>{sim.riskScore}/100</strong>
            </span>
            <PrimaryButton variant="secondary" size="sm" onClick={handleRunSim}>
              <Activity className="h-3.5 w-3.5" />
              Re-Simulate
            </PrimaryButton>
            <PrimaryButton
              variant="primary"
              size="sm"
              onClick={() => {
                onRequestTransition(issueKey, targetTransition, `Governed transition requested from Issue Panel (${issueKey})`);
                handleRunSim();
              }}
            >
              <Zap className="h-3.5 w-3.5" />
              Request Governed Action
            </PrimaryButton>
          </div>
        </div>

        {/* Policy Summary Pills */}
        <div className="space-y-1.5">
          {sim.policyResults.map((pr) => (
            <div
              key={pr.policyId}
              className="flex items-center justify-between rounded px-2.5 py-1.5 text-[11.5px]"
              style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono-tabular font-semibold">{pr.policySlug}</span>
                <span className="truncate" style={{ color: 'var(--text-secondary)' }}>
                  {pr.summary}
                </span>
              </div>
              <VerdictPill verdict={pr.value === 'TRUE' ? 'ALLOW' : pr.value === 'UNKNOWN' ? 'UNKNOWN' : pr.verdictContribution} />
            </div>
          ))}
        </div>

        {/* Active Request / Findings Strip */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11.5px]"
          style={{ borderTop: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2">
            <span style={{ color: 'var(--text-muted)' }}>Active Request:</span>
            {latestReq ? (
              <>
                <span className="font-mono-tabular">{latestReq.id}</span>
                <StatusPill status={latestReq.status} />
              </>
            ) : (
              <span style={{ color: 'var(--text-secondary)' }}>None</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span style={{ color: 'var(--text-muted)' }}>Open Findings:</span>
            <span className="font-mono-tabular font-semibold">{issueFindings.length}</span>
          </div>
        </div>
      </div>

      {/* Remediation Preview */}
      {sim.remediationPlan.paths[0] && (
        <div
          className="rounded-md p-3 space-y-2"
          style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Remediation Path
            </span>
            <FingerprintChip label="Evidence" hash={sim.evidenceFingerprint} />
          </div>
          <ol className="space-y-1 text-[12px]">
            {sim.remediationPlan.paths[0].steps.map((step) => (
              <li key={step.order} className="flex items-start gap-2">
                <span className="font-mono-tabular text-[11px] font-semibold" style={{ color: 'var(--accent)' }}>
                  {step.order}.
                </span>
                <span style={{ color: 'var(--text-secondary)' }}>{step.description}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Local Demo Helper Strip */}
      {sec42 && (
        <div
          className="flex items-center justify-between rounded-md px-3 py-2 text-[11.5px]"
          style={{ backgroundColor: 'var(--bg-surface)', border: '1px dashed var(--border-strong)' }}
        >
          <span style={{ color: 'var(--text-secondary)' }}>
            Demo Dependency <strong className="font-mono-tabular">SEC-42</strong> is currently{' '}
            <strong className="font-mono-tabular">{sec42.statusName}</strong>
          </span>
          {sec42.statusCategory === 'done' ? (
            <PrimaryButton
              variant="danger"
              size="sm"
              onClick={() => {
                onSimulateDependencyFlip('SEC-42', 'Reopened', 'indeterminate');
                setTimeout(handleRunSim, 0);
              }}
            >
              <RefreshCw className="h-3 w-3" />
              Simulate Reopen SEC-42
            </PrimaryButton>
          ) : (
            <PrimaryButton
              variant="secondary"
              size="sm"
              onClick={() => {
                onSimulateDependencyFlip('SEC-42', 'Done', 'done');
                setTimeout(handleRunSim, 0);
              }}
            >
              <CheckCircle2 className="h-3 w-3" />
              Resolve SEC-42 → Done
            </PrimaryButton>
          )}
        </div>
      )}
    </div>
  );
}
