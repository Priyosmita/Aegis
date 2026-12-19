import React, { useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Play, ShieldAlert, Zap } from 'lucide-react';
import type { ActionRequest, ActionType, GraphNode } from '@shared/types';
import {
  EmptyState,
  ErrorBanner,
  FingerprintChip,
  PrimaryButton,
  SectionCard,
  StatusPill,
  VerdictPill,
  formatRelativeTime,
} from '@/components/Primitives';

export function ActionGatewayPage({
  nodes,
  requests,
  onRequestAction,
  onExecuteAction,
  onInspectSimulation,
}: {
  nodes: GraphNode[];
  requests: ActionRequest[];
  onRequestAction: (input: {
    targetExternalKey: string;
    actionType: ActionType;
    transitionName: string;
    rationale: string;
    actorType: ActionRequest['actorType'];
    agentId?: string;
  }) => void;
  onExecuteAction: (requestId: string, actorType: ActionRequest['actorType'], agentId?: string) => { ok: boolean; message: string };
  onInspectSimulation: (issueKey: string) => void;
}) {
  const selectable = nodes.filter((n) => n.provenance.status !== 'RESTRICTED');
  const [targetKey, setTargetKey] = useState('REL-101');
  const [transitionName, setTransitionName] = useState('Approved');
  const [actorType, setActorType] = useState<ActionRequest['actorType']>('MCP_AGENT');
  const [rationale, setRationale] = useState('Release v4.8.0 readiness verified — requesting governed transition.');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    onRequestAction({
      targetExternalKey: targetKey,
      actionType: targetKey === 'INC-77' ? 'JIRA_CLOSE_INCIDENT' : 'JIRA_TRANSITION_ISSUE',
      transitionName,
      rationale,
      actorType,
      agentId: actorType === 'MCP_AGENT' ? 'mcp-meridian-release-bot' : actorType === 'ROVO_AGENT' ? 'rovo-aegis-guardian' : undefined,
    });
  };

  return (
    <div className="space-y-4">
      {/* Request Submission Form */}
      <SectionCard
        title="Submit Governed Action Request"
        subtitle="12-stage lifecycle: AuthZ → Intent Validation → Fresh Evidence → Butterfly Simulation → 3-Valued Policy → Approval → Live Revalidation → Verified Jira Execution."
      >
        <form onSubmit={handleSubmit} className="grid gap-3 md:grid-cols-12 items-end">
          <div className="md:col-span-2">
            <label className="block text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>Target Issue</label>
            <select
              value={targetKey}
              onChange={(e) => setTargetKey(e.target.value)}
              className="w-full rounded px-2.5 py-1.5 text-[12px] font-mono-tabular"
              style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
            >
              {selectable.map((n) => (
                <option key={n.id} value={n.externalKey}>{n.externalKey}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>Transition</label>
            <select
              value={transitionName}
              onChange={(e) => setTransitionName(e.target.value)}
              className="w-full rounded px-2.5 py-1.5 text-[12px] font-mono-tabular"
              style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
            >
              <option value="Approved">Approved</option>
              <option value="Released">Released</option>
              <option value="Closed">Closed</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>Actor Channel</label>
            <select
              value={actorType}
              onChange={(e) => setActorType(e.target.value as ActionRequest['actorType'])}
              className="w-full rounded px-2.5 py-1.5 text-[12px] font-mono-tabular"
              style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
            >
              <option value="MCP_AGENT">MCP_AGENT</option>
              <option value="ROVO_AGENT">ROVO_AGENT</option>
              <option value="HUMAN">HUMAN</option>
            </select>
          </div>
          <div className="md:col-span-4">
            <label className="block text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>Rationale (Never Parsed as Override)</label>
            <input
              value={rationale}
              onChange={(e) => setRationale(e.target.value)}
              required
              className="w-full rounded px-2.5 py-1.5 text-[12px]"
              style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}
            />
          </div>
          <div className="md:col-span-2">
            <PrimaryButton type="submit" variant="primary" className="w-full">
              <Zap className="h-3.5 w-3.5" />
              Request Action
            </PrimaryButton>
          </div>
        </form>
      </SectionCard>

      {feedback && (
        feedback.ok ? (
          <div
            className="flex items-center gap-2 rounded-md px-3.5 py-2.5 text-[12px]"
            style={{ backgroundColor: 'var(--sem-allow-bg)', border: '1px solid var(--sem-allow-border)', color: 'var(--sem-allow-fg)' }}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback.message}</span>
          </div>
        ) : (
          <ErrorBanner message={feedback.message} onDismiss={() => setFeedback(null)} />
        )
      )}

      {/* Action Requests Queue */}
      <SectionCard title="Action Gateway Queue & Live Revalidation" subtitle="Executing an approved request triggers synchronous live Jira revalidation against the bound evidenceFingerprint.">
        {requests.length === 0 ? (
          <EmptyState
            title="No Action Requests Yet"
            description="Submit a governed transition above (e.g., REL-101 → Approved) to initiate the 12-stage Action Gateway lifecycle."
          />
        ) : (
          <div className="space-y-3">
            {requests.map((req) => {
              const drifted = Boolean(req.liveEvidenceFingerprint && req.liveEvidenceFingerprint !== req.evidenceFingerprint);
              return (
                <div
                  key={req.id}
                  className="rounded-md p-3.5 space-y-2.5"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: `1px solid ${req.status === 'STALE' ? 'var(--sem-block-border)' : 'var(--border-subtle)'}`,
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular font-semibold text-[12.5px]">{req.id}</span>
                      <span className="font-mono-tabular font-semibold" style={{ color: 'var(--accent)' }}>
                        {req.targetExternalKey} → {req.parameters.transitionName}
                      </span>
                      <VerdictPill verdict={req.verdict} />
                      <StatusPill status={req.status} />
                    </div>
                    <div className="flex items-center gap-2">
                      <PrimaryButton variant="secondary" size="sm" onClick={() => onInspectSimulation(req.targetExternalKey)}>
                        <Activity className="h-3.5 w-3.5" />
                        Butterfly Impact
                      </PrimaryButton>
                      {(req.status === 'APPROVED' || req.status === 'STALE') && (
                        <PrimaryButton
                          variant={req.status === 'STALE' ? 'danger' : 'primary'}
                          size="sm"
                          onClick={() => {
                            const res = onExecuteAction(req.id, req.actorType, req.agentId);
                            setFeedback(res);
                          }}
                        >
                          <Play className="h-3.5 w-3.5" />
                          {req.status === 'STALE' ? 'Attempt Stale Execution (Test Block)' : 'Execute & Verify Live'}
                        </PrimaryButton>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
                    <span>Requester: <strong>{req.requesterDisplayName}</strong> ({req.actorType})</span>
                    <span>·</span>
                    <span>Updated {formatRelativeTime(req.updatedAt)}</span>
                    {req.verifiedJiraStatus && (
                      <>
                        <span>·</span>
                        <span style={{ color: 'var(--sem-allow-fg)' }}>Verified Jira Status: <strong>{req.verifiedJiraStatus}</strong></span>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <FingerprintChip label="Action FP" hash={req.actionFingerprint} />
                    <FingerprintChip label="Bound Evidence FP" hash={req.evidenceFingerprint} />
                    {drifted && req.liveEvidenceFingerprint && (
                      <FingerprintChip label="Live Drifted FP" hash={req.liveEvidenceFingerprint} drifted />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
