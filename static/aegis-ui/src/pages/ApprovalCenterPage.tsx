import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Lock, XCircle } from 'lucide-react';
import type { ActionRequest, BootstrapContext } from '@shared/types';
import {
  EmptyState,
  ErrorBanner,
  FingerprintChip,
  PillInput,
  PrimaryButton,
  SectionCard,
  SegmentedPills,
  StatusPill,
  formatRelativeTime,
} from '@/components/Primitives';

export function ApprovalCenterPage({
  bootstrap,
  requests,
  onDecideApproval,
}: {
  bootstrap: BootstrapContext;
  requests: ActionRequest[];
  onDecideApproval: (approvalId: string, decision: 'APPROVED' | 'REJECTED', rationale: string) => Promise<{ ok: boolean; message?: string }>;
}) {
  const [tab, setTab] = useState<'PENDING' | 'APPROVED' | 'STALE' | 'ALL'>('PENDING');
  const [rationales, setRationales] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [deciding, setDeciding] = useState<{ id: string; decision: 'APPROVED' | 'REJECTED' } | null>(null);

  const items = requests.flatMap((req) => req.approvals.map((appr) => ({ req, appr })));
  const filtered = items.filter(({ appr }) => (tab === 'ALL' ? true : appr.decision === tab));

  const handleDecision = async (approvalId: string, decision: 'APPROVED' | 'REJECTED') => {
    setError(null);
    setDeciding({ id: approvalId, decision });
    try {
      const note =
        rationales[approvalId]?.trim() ||
        (decision === 'APPROVED'
          ? 'Verified all governance gates via live Butterfly evidence.'
          : 'Rejected due to unresolved risk.');
      const res = await onDecideApproval(approvalId, decision, note);
      if (!res.ok) setError(res.message ?? 'Approval decision rejected by server.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Approval decision failed.');
    } finally {
      setDeciding(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedPills
          layoutGroupId="approvals-filter-pills"
          value={tab}
          onChange={setTab}
          options={(['PENDING', 'APPROVED', 'STALE', 'ALL'] as const).map((t) => ({
            value: t,
            label: t,
            count: items.filter(({ appr }) => (t === 'ALL' ? true : appr.decision === t)).length,
          }))}
        />
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <SectionCard
        title="Cryptographically State-Bound Approval Center"
        subtitle="Approvals bind to exact actionFingerprint + evidenceFingerprint with server-enforced Separation of Duties (approver != requester)."
      >
        {filtered.length === 0 ? (
          <EmptyState
            title={`No ${tab} Approvals`}
            description="Submit a release transition request in Action Gateway or switch filter pills above to inspect approved or invalidated records."
          />
        ) : (
          <div className="space-y-3">
            {filtered.map(({ req, appr }) => {
              const isSelfRequester = bootstrap.callerAccountId === req.requesterAccountId;
              return (
                <div
                  key={appr.id}
                  className="rounded-[20px] p-4 space-y-3.5"
                  style={{
                    backgroundColor: 'var(--bg-inset)',
                    border: `1px solid ${appr.decision === 'STALE' ? 'var(--sem-block-border)' : 'var(--border-subtle)'}`,
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-tabular font-semibold">{appr.id}</span>
                      <span className="rounded-full px-2.5 py-0.5 font-mono-tabular font-semibold text-[12px]" style={{ color: 'var(--accent)', backgroundColor: 'var(--accent-bg)' }}>
                        {req.targetExternalKey} → {req.parameters.transitionName}
                      </span>
                      <StatusPill status={appr.decision} />
                      <span className="text-[11px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
                        Role: {appr.requiredRole}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
                      Requested by {req.requesterDisplayName} · {formatRelativeTime(req.createdAt)}
                    </span>
                  </div>

                  {appr.decision === 'STALE' && (
                    <div
                      className="flex items-start gap-2.5 rounded-2xl p-3.5 text-[12px]"
                      style={{ backgroundColor: 'var(--sem-block-bg)', border: '1px solid var(--sem-block-border)', color: 'var(--sem-block-fg)' }}
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <div>
                        <strong>Invalidated by Integrity Radar / Live Revalidation:</strong>{' '}
                        {appr.invalidationReason ?? 'Dependency state drifted after approval.'}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <FingerprintChip label="Action" hash={appr.actionFingerprint} />
                    <FingerprintChip label="Evidence" hash={appr.evidenceFingerprint} drifted={appr.decision === 'STALE'} />
                    <span className="rounded-full px-3 py-0.5 text-[11px] font-mono-tabular" style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-muted)' }}>
                      Watched: {appr.evidenceDependencyKeys.join(', ')}
                    </span>
                  </div>

                  {appr.decision === 'PENDING' && (
                    <div className="pt-3 space-y-2.5" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                      {isSelfRequester && (
                        <div
                          className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-[11.5px]"
                          style={{ backgroundColor: 'var(--sem-review-bg)', color: 'var(--sem-review-fg)', border: '1px solid var(--sem-review-border)' }}
                        >
                          <Lock className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            <strong>Separation of Duties Active:</strong> You requested this action. Server-side{' '}
                            <code className="font-mono-tabular">SOD_VIOLATION</code> blocks self-approval; an independent reviewer account must approve.
                          </span>
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-2.5">
                        <PillInput
                          type="text"
                          value={rationales[appr.id] ?? ''}
                          onChange={(e) => setRationales((prev) => ({ ...prev, [appr.id]: e.target.value }))}
                          placeholder="Approval / rejection rationale (recorded in Evidence Ledger)..."
                          className="flex-1 min-w-[240px]"
                        />
                        <PrimaryButton
                          variant="accent"
                          size="sm"
                          disabled={deciding?.id === appr.id}
                          onClick={() => void handleDecision(appr.id, 'APPROVED')}
                        >
                          {deciding?.id === appr.id && deciding.decision === 'APPROVED' ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Approving...
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Approve Action
                            </>
                          )}
                        </PrimaryButton>
                        <PrimaryButton
                          variant="danger"
                          size="sm"
                          disabled={deciding?.id === appr.id}
                          onClick={() => void handleDecision(appr.id, 'REJECTED')}
                        >
                          {deciding?.id === appr.id && deciding.decision === 'REJECTED' ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Rejecting...
                            </>
                          ) : (
                            <>
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </>
                          )}
                        </PrimaryButton>
                      </div>
                    </div>
                  )}

                  {appr.rationale && appr.decision !== 'PENDING' && (
                    <div className="text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
                      <strong>{appr.approverDisplayName}:</strong> “{appr.rationale}”
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
