import React, { useState } from 'react';
import { Activity, Check, RefreshCw } from 'lucide-react';
import type { IntegrityFinding } from '@shared/types';
import {
  EmptyState,
  PrimaryButton,
  SectionCard,
  SegmentedPills,
  SeverityBadge,
  SideDrawer,
  StatusPill,
  formatRelativeTime,
} from '@/components/Primitives';

export function IntegrityRadarPage({
  findings,
  onScanNow,
  onAcknowledge,
  onInspectButterflyInNewTab,
}: {
  findings: IntegrityFinding[];
  onScanNow: () => Promise<{ scannedNodes: number; invalidatedCount?: number }>;
  onAcknowledge: (id: string) => void;
  onInspectButterflyInNewTab: (issueKey: string) => void;
}) {
  const [selected, setSelected] = useState<IntegrityFinding | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'RESOLVED'>('ALL');
  const [scanning, setScanning] = useState(false);
  const [scanMsg, setScanMsg] = useState<string | null>(null);

  const visible = findings.filter((f) => (statusFilter === 'ALL' ? true : f.status === statusFilter));

  const handleScan = async () => {
    setScanning(true);
    setScanMsg(null);
    try {
      const res = await onScanNow();
      setScanMsg(
        `Scanned ${res.scannedNodes} live Jira issue(s) — ${res.invalidatedCount ?? 0} approval(s) invalidated.`
      );
    } catch (err) {
      setScanMsg(err instanceof Error ? err.message : 'Radar scan failed.');
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="space-y-4">
      <SectionCard
        title="Integrity Radar — Continuous Drift & Risk Inbox"
        subtitle="Observes Jira/Confluence events asynchronously (Detective tier) and invalidates drifted approvals."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <SegmentedPills
              layoutGroupId="radar-filter-pills"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: 'ALL', label: 'ALL', count: findings.length },
                { value: 'OPEN', label: 'OPEN', count: findings.filter((f) => f.status === 'OPEN').length },
                { value: 'RESOLVED', label: 'RESOLVED', count: findings.filter((f) => f.status === 'RESOLVED').length },
              ]}
            />
            <PrimaryButton variant="primary" size="sm" disabled={scanning} onClick={handleScan}>
              <RefreshCw className={`h-3.5 w-3.5 ${scanning ? 'animate-spin' : ''}`} />
              {scanning ? 'Scanning Jira...' : 'Reconcile Now'}
            </PrimaryButton>
          </div>
        }
      >
        {scanMsg && (
          <div
            className="mb-3 rounded-2xl px-4 py-2 text-[11.5px]"
            style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}
          >
            {scanMsg}
          </div>
        )}
        {visible.length === 0 ? (
          <EmptyState
            title="All Organizational Commitments Valid"
            description="No active drift or stale approvals detected. Integrity Radar automatically opens findings when linked Jira dependencies change state."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                  <th className="py-2.5 pr-3 font-medium">Severity</th>
                  <th className="py-2.5 pr-3 font-medium">Type</th>
                  <th className="py-2.5 pr-3 font-medium">Target</th>
                  <th className="py-2.5 pr-3 font-medium">Summary</th>
                  <th className="py-2.5 pr-3 font-medium">Status</th>
                  <th className="py-2.5 pr-3 font-medium">Detected</th>
                  <th className="py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {visible.map((f) => (
                  <tr key={f.id} onClick={() => setSelected(f)} className="cursor-pointer transition-colors hover:bg-white/[0.02]">
                    <td className="py-3 pr-3"><SeverityBadge severity={f.severity} /></td>
                    <td className="py-3 pr-3 font-mono-tabular text-[11px]">{f.findingType}</td>
                    <td className="py-3 pr-3 font-mono-tabular font-semibold" style={{ color: 'var(--accent)' }}>
                      {f.targetExternalKey}
                    </td>
                    <td className="py-3 pr-3">{f.summary}</td>
                    <td className="py-3 pr-3"><StatusPill status={f.status} /></td>
                    <td className="py-3 pr-3 font-mono-tabular text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {formatRelativeTime(f.lastSeenAt)}
                    </td>
                    <td className="py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1.5">
                        {f.status === 'OPEN' && (
                          <PrimaryButton variant="secondary" size="sm" onClick={() => onAcknowledge(f.id)}>
                            <Check className="h-3 w-3" />
                            Ack
                          </PrimaryButton>
                        )}
                        <PrimaryButton variant="secondary" size="sm" onClick={() => onInspectButterflyInNewTab(f.targetExternalKey)}>
                          <Activity className="h-3.5 w-3.5" />
                          Tab: Butterfly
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
            <dl className="grid grid-cols-2 gap-2.5 rounded-2xl p-4 font-mono-tabular text-[11px]" style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-subtle)' }}>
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
                onInspectButterflyInNewTab(selected.targetExternalKey);
                setSelected(null);
              }}
            >
              <Activity className="h-3.5 w-3.5" />
              Open Blast Radius in New Butterfly Tab
            </PrimaryButton>
          </div>
        )}
      </SideDrawer>
    </div>
  );
}
