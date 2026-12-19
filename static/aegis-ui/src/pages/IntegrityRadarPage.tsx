import React, { useState } from 'react';
import { Activity, Check, RefreshCw } from 'lucide-react';
import type { IntegrityFinding } from '@shared/types';
import {
  EmptyState,
  PrimaryButton,
  SectionCard,
  SeverityBadge,
  SideDrawer,
  StatusPill,
  formatRelativeTime,
} from '@/components/Primitives';

export function IntegrityRadarPage({
  findings,
  onScanNow,
  onAcknowledge,
  onInspectButterfly,
}: {
  findings: IntegrityFinding[];
  onScanNow: () => void;
  onAcknowledge: (id: string) => void;
  onInspectButterfly: (issueKey: string) => void;
}) {
  const [selected, setSelected] = useState<IntegrityFinding | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'RESOLVED'>('ALL');

  const visible = findings.filter((f) => (statusFilter === 'ALL' ? true : f.status === statusFilter));

  return (
    <div className="space-y-4">
      <SectionCard
        title="Integrity Radar — Continuous Drift & Risk Inbox"
        subtitle="Observes Jira/Confluence events asynchronously (Detective tier) and invalidates drifted approvals. Synchronous blocking occurs in Action Gateway."
        actions={
          <div className="flex items-center gap-2">
            {(['ALL', 'OPEN', 'RESOLVED'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className="rounded px-2 py-1 text-[11px] font-mono-tabular cursor-pointer"
                style={{
                  backgroundColor: statusFilter === st ? 'var(--text-primary)' : 'var(--bg-surface)',
                  color: statusFilter === st ? 'var(--bg-canvas)' : 'var(--text-secondary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {st}
              </button>
            ))}
            <PrimaryButton variant="primary" size="sm" onClick={onScanNow}>
              <RefreshCw className="h-3.5 w-3.5" />
              Run Reconciliation Scan
            </PrimaryButton>
          </div>
        }
      >
        {visible.length === 0 ? (
          <EmptyState
            title="All Organizational Commitments Valid"
            description="No active drift or stale approvals detected. Reopen SEC-42 from Overview or Issue Panel to watch Integrity Radar invalidate active approvals."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                  <th className="py-2 pr-3 font-medium">Severity</th>
                  <th className="py-2 pr-3 font-medium">Type</th>
                  <th className="py-2 pr-3 font-medium">Target</th>
                  <th className="py-2 pr-3 font-medium">Summary</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 pr-3 font-medium">Detected</th>
                  <th className="py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {visible.map((f) => (
                  <tr key={f.id} onClick={() => setSelected(f)} className="cursor-pointer">
                    <td className="py-2.5 pr-3"><SeverityBadge severity={f.severity} /></td>
                    <td className="py-2.5 pr-3 font-mono-tabular text-[11px]">{f.findingType}</td>
                    <td className="py-2.5 pr-3 font-mono-tabular font-semibold" style={{ color: 'var(--accent)' }}>
                      {f.targetExternalKey}
                    </td>
                    <td className="py-2.5 pr-3">{f.summary}</td>
                    <td className="py-2.5 pr-3"><StatusPill status={f.status} /></td>
                    <td className="py-2.5 pr-3 font-mono-tabular text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {formatRelativeTime(f.lastSeenAt)}
                    </td>
                    <td className="py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1.5">
                        {f.status === 'OPEN' && (
                          <PrimaryButton variant="secondary" size="sm" onClick={() => onAcknowledge(f.id)}>
                            <Check className="h-3 w-3" />
                            Ack
                          </PrimaryButton>
                        )}
                        <PrimaryButton variant="ghost" size="sm" onClick={() => onInspectButterfly(f.targetExternalKey)}>
                          <Activity className="h-3.5 w-3.5" />
                          Butterfly
                        </PrimaryButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SideDrawer
        open={Boolean(selected)}
        title={selected?.summary ?? ''}
        subtitle={selected ? `${selected.findingType} · ${selected.targetExternalKey}` : undefined}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="space-y-4 text-[12px]">
            <div className="flex items-center gap-2">
              <SeverityBadge severity={selected.severity} />
              <StatusPill status={selected.status} />
            </div>
            <p style={{ color: 'var(--text-secondary)' }}>{selected.details}</p>
            <dl className="grid grid-cols-2 gap-2 rounded p-3 font-mono-tabular text-[11px]" style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
              <dt style={{ color: 'var(--text-muted)' }}>Dedupe Key</dt>
              <dd className="truncate">{selected.dedupeKey}</dd>
              <dt style={{ color: 'var(--text-muted)' }}>Trigger Event</dt>
              <dd className="truncate">{selected.triggerEventId ?? 'Scheduled Sweep'}</dd>
              <dt style={{ color: 'var(--text-muted)' }}>Policy</dt>
              <dd>{selected.relatedPolicySlug ?? '—'}</dd>
              <dt style={{ color: 'var(--text-muted)' }}>Owner</dt>
              <dd>{selected.ownerDisplayName ?? 'Unassigned'}</dd>
            </dl>
            <PrimaryButton
              variant="primary"
              className="w-full"
              onClick={() => {
                onInspectButterfly(selected.targetExternalKey);
                setSelected(null);
              }}
            >
              <Activity className="h-3.5 w-3.5" />
              Inspect Blast Radius & Remediation in Butterfly
            </PrimaryButton>
          </div>
        )}
      </SideDrawer>
    </div>
  );
}
