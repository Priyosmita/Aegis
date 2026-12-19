import React, { useState } from 'react';
import { AlertTriangle, ArrowUpRight, CheckCircle2, RefreshCw, X } from 'lucide-react';
import type { ActionRequest, GraphNode, IntegrityFinding, SimulationResult } from '@shared/types';
import { AegisMark, AirlockGateIcon, BifurcateIcon } from '@/components/Icons';
import {
  FingerprintChip,
  PillSelect,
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
  onClose,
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
  onClose?: () => void;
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
    <div
      className="mx-auto w-full max-w-2xl rounded-[26px] p-3.5 sm:p-5 space-y-3.5 sm:space-y-4"
      style={{
        backgroundColor: 'var(--bg-frame)',
        border: '1px solid var(--border-strong)',
        boxShadow: '0 28px 72px rgba(0, 0, 0, 0.65)',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="bento-card flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
            style={{ backgroundColor: 'var(--accent-solid)', color: 'var(--accent-ink)' }}
          >
            <AegisMark className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-tabular text-[13px] font-semibold">{node.externalKey}</span>
              <StatusPill status={node.statusName ?? 'Open'} />
              <ProvenanceBadge status={node.provenance.status} source={node.provenance.source} />
            </div>
            <p className="mt-0.5 text-[12px] truncate max-w-md" style={{ color: 'var(--text-secondary)' }}>
              {node.title}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onOpenGlobal && (
            <PrimaryButton variant="secondary" size="sm" onClick={onOpenGlobal}>
              Full Workspace
              <ArrowUpRight className="h-3.5 w-3.5" />
            </PrimaryButton>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full cursor-pointer transition-colors hover:bg-white/10"
              style={{
                backgroundColor: 'var(--bg-inset)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
              title="Close Issue Panel (Esc)"
              aria-label="Close Issue Panel"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {latestReq?.status === 'STALE' && (
        <div
          className="rounded-[20px] p-4 text-[12px]"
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
          <div className="mt-2.5 flex flex-wrap gap-2">
            <FingerprintChip label="Approved FP" hash={latestReq.evidenceFingerprint} />
            {latestReq.liveEvidenceFingerprint && (
              <FingerprintChip label="Live FP" hash={latestReq.liveEvidenceFingerprint} drifted />
            )}
          </div>
        </div>
      )}

      <div className="bento-card p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <PillSelect
              value={targetTransition}
              onChange={(e) => {
                setTargetTransition(e.target.value);
                setSim(onSimulate(issueKey, e.target.value));
              }}
            >
              <option value="Approved">→ Approved</option>
              <option value="Released">→ Released</option>
              <option value="Done">→ Done</option>
            </PillSelect>
            <VerdictPill verdict={sim.verdict} />
          </div>
          <div className="flex items-center gap-2">
            <PrimaryButton variant="secondary" size="sm" onClick={handleRunSim}>
              <BifurcateIcon className="h-3.5 w-3.5" />
              Simulate
            </PrimaryButton>
            <PrimaryButton
              variant="primary"
              size="sm"
              onClick={() => {
                onRequestTransition(issueKey, targetTransition, `Governed transition requested from Issue Panel (${issueKey})`);
                handleRunSim();
              }}
            >
              <AirlockGateIcon className="h-3.5 w-3.5" />
              Request Action
            </PrimaryButton>
          </div>
        </div>

        <div className="space-y-2">
          {sim.policyResults.map((pr) => (
            <div
              key={pr.policyId}
              className="flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2 text-[11.5px]"
              style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-subtle)' }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono-tabular font-semibold shrink-0">{pr.policySlug}</span>
                <span className="truncate" style={{ color: 'var(--text-secondary)' }}>
                  {pr.summary}
                </span>
              </div>
              <VerdictPill verdict={pr.value === 'TRUE' ? 'ALLOW' : pr.value === 'UNKNOWN' ? 'UNKNOWN' : pr.verdictContribution} />
            </div>
          ))}
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-2 pt-2.5 text-[11.5px]"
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

      {sec42 && (
        <div className="bento-card flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[11.5px]">
          <span style={{ color: 'var(--text-secondary)' }}>
            Blocker <strong className="font-mono-tabular">SEC-42</strong> is{' '}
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
              Reopen SEC-42
            </PrimaryButton>
          ) : (
            <PrimaryButton
              variant="accent"
              size="sm"
              onClick={() => {
                onSimulateDependencyFlip('SEC-42', 'Done', 'done');
                setTimeout(handleRunSim, 0);
              }}
            >
              <CheckCircle2 className="h-3 w-3" />
              Resolve SEC-42
            </PrimaryButton>
          )}
        </div>
      )}
    </div>
  );
}
