import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Lock, XCircle } from 'lucide-react';
import type { ActionRequest, BootstrapContext } from '@shared/types';
import {
  EmptyState,
  ErrorBanner,
  FingerprintChip,
  PrimaryButton,
  SectionCard,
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
  onDecideApproval: (approvalId: string, decision: 'APPROVED' | 'REJECTED', rationale: string) => { ok: boolean; message?: string };
}) {
  const [tab, setTab] = useState<'PENDING' | 'APPROVED' | 'STALE' | 'ALL'>('PENDING');
  const [rationales, setRationales] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const items = requests.flatMap((req) => req.approvals.map((appr) => ({ req, appr })));
  const filtered = items.filter(({ appr }) => {
    if (tab === 'ALL') return true;
    return appr.decision === tab;
  });

  const handleDecision = (approvalId: string, decision: 'APPROVED' | 'REJECTED') => {
    setError(null);
    const note = rationales[approvalId]?.trim() || (decision === 'APPROVED' ? 'Verified all security & QA gates via Butterfly evidence.' : 'Rejected due to unresolved risk.');
    const res = onDecideApproval(approvalId, decision, note);
    if (!res.ok) setError(res.message ?? 'Approval decision rejected by server.');
  };

  return (
    <div className="space-y-4">
      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5">
        {(['PENDING', 'APPROVED', 'STALE', 'ALL'] as const).map((t) => {
          const count = items.filter(({ appr }) => (t === 'ALL' ? true : appr.decision === t)).length;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className="rounded px-3 py-1.5 text-[12px] font-medium cursor-pointer"
              style={{
                backgroundColor: tab === t ? 'var(--text-primary)' : 'var(--bg-surface)',
                color: tab === t ? 'var(--bg-canvas)' : 'var(--text-secondary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {t} <span className="ml-1 font-mono-tabular opacity-75">({count})</span>
            </button>
          );
        })}
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <SectionCard
        title="Cryptographically State-Bound Approval Center"
        subtitle="Approvals bind to exact actionFingerprint + evidenceFingerprint with server-enforced Separation of Duties (approver != requester)."
      >
        {filtered.length === 0 ? (
          <EmptyState
            title={`No ${tab} Approvals`}
            description="Submit a release transition request in Action Gateway or switch tabs to inspect approved or invalidated records."
          />
        ) : (
          <div className="space-y-3">
            {filtered.map(({ req, appr }) => {
              const isSelfRequester = bootstrap.callerAccountId === req.requesterAccountId;
              return (
                <div
                  key={appr.id}
                  className="rounded-md p-4 space-y-3"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: `1px solid ${appr.decision === 'STALE' ? 'var(--sem-block-border)' : 'var(--border-subtle)'}`,
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular font-semibold">{appr.id}</span>
                      <span className="font-mono-tabular font-semibold" style={{ color: 'var(--accent)' }}>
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

                  {/* Stale Invalidation Callout */}
                  {appr.decision === 'STALE' && (
                    <div
                      className="flex items-start gap-2 rounded p-2.5 text-[12px]"
                      style={{ backgroundColor: 'var(--sem-block-bg)', border: '1px solid var(--sem-block-border)', color: 'var(--sem-block-fg)' }}
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <div>
                        <strong>Invalidated by Integrity Radar / Live Revalidation:</strong>{' '}
                        {appr.invalidationReason ?? 'Dependency state drifted after approval.'}
                      </div>
                    </div>
                  )}

                  {/* Bound Fingerprints & Dependencies */}
                  <div className="flex flex-wrap items-center gap-2">
                    <FingerprintChip label="Action" hash={appr.actionFingerprint} />
                    <FingerprintChip label="Evidence" hash={appr.evidenceFingerprint} drifted={appr.decision === 'STALE'} />
                    <span className="text-[11px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
                      Watched Deps: {appr.evidenceDependencyKeys.join(', ')}
                    </span>
                  </div>

                  {/* Pending Sign-Off Controls */}
                  {appr.decision === 'PENDING' && (
                    <div className="pt-2 space-y-2" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                      {isSelfRequester && (
                        <div
                          className="flex items-center gap-2 rounded px-2.5 py-1.5 text-[11.5px]"
                          style={{ backgroundColor: 'var(--sem-review-bg)', color: 'var(--sem-review-fg)', border: '1px solid var(--sem-review-border)' }}
                        >
                          <Lock className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            <strong>Separation of Duties Active:</strong> You are the requester. Clicking Approve will test server-side{' '}
                            <code className="font-mono-tabular">SOD_VIOLATION</code> rejection, or switch persona in the top bar to Security Lead.
                          </span>
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={rationales[appr.id] ?? ''}
                          onChange={(e) => setRationales((prev) => ({ ...prev, [appr.id]: e.target.value }))}
                          placeholder="Approval / rejection rationale (recorded in Evidence Ledger)..."
                          className="flex-1 min-w-[240px] rounded px-2.5 py-1.5 text-[12px]"
                          style={{ backgroundColor: 'var(--bg-canvas)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}
                        />
                        <PrimaryButton variant="primary" size="sm" onClick={() => handleDecision(appr.id, 'APPROVED')}>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve Action
                        </PrimaryButton>
                        <PrimaryButton variant="danger" size="sm" onClick={() => handleDecision(appr.id, 'REJECTED')}>
                          <XCircle className="h-3.5 w-3.5" />
                          Reject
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
