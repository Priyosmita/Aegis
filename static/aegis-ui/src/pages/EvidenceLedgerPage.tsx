import React, { useEffect, useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { AttestedSealIcon, BoundaryAlertIcon } from '@/components/Icons';
import type { ChainVerificationResult, LedgerEntry } from '@shared/types';
import {
  EmptyState,
  FingerprintChip,
  PillInput,
  PrimaryButton,
  SectionCard,
  SideDrawer,
  VerdictPill,
  formatRelativeTime,
} from '@/components/Primitives';

function escapeCsvCell(val: unknown): string {
  let str = String(val ?? '');
  if (/^[=+\-@]/.test(str)) str = `'${str}`;
  return `"${str.replace(/"/g, '""')}"`;
}

export function EvidenceLedgerPage({
  entries,
  onVerifyChain,
}: {
  entries: LedgerEntry[];
  onVerifyChain: () => Promise<ChainVerificationResult>;
}) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<LedgerEntry | null>(null);
  const [chainCheck, setChainCheck] = useState<ChainVerificationResult>({
    valid: true,
    checkedCount: entries.length,
    latestHash: '0'.repeat(64),
    verifiedAt: new Date().toISOString(),
  });

  useEffect(() => {
    void onVerifyChain().then(setChainCheck).catch(() => {});
  }, [entries.length, onVerifyChain]);

  const filtered = useMemo(() => {
    const rev = [...entries].reverse();
    if (!search.trim()) return rev;
    const q = search.toLowerCase();
    return rev.filter((e) =>
      `${e.seq} ${e.eventType} ${e.targetExternalKey ?? ''} ${e.actorDisplayName} ${e.correlationId}`
        .toLowerCase()
        .includes(q)
    );
  }, [entries, search]);

  const handleExport = async (format: 'JSON' | 'CSV') => {
    const verification = await onVerifyChain();
    let content = '';
    let mime = 'application/json';
    if (format === 'JSON') {
      content = JSON.stringify({ chainIntegrity: verification, entries }, null, 2);
    } else {
      mime = 'text/csv;charset=utf-8;';
      const header = ['seq', 'id', 'correlationId', 'eventType', 'actorType', 'actorDisplayName', 'targetExternalKey', 'verdict', 'entryHash', 'createdAt'];
      const rows = entries.map((e) =>
        [e.seq, e.id, e.correlationId, e.eventType, e.actorType, e.actorDisplayName, e.targetExternalKey ?? '', e.verdict ?? '', e.entryHash, e.createdAt]
          .map(escapeCsvCell)
          .join(',')
      );
      content = [header.join(','), ...rows].join('\n');
    }
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aegis-evidence-ledger.${format.toLowerCase()}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] px-5 py-3.5"
        style={{
          backgroundColor: chainCheck.valid ? 'var(--sem-allow-bg)' : 'var(--sem-block-bg)',
          border: `1px solid ${chainCheck.valid ? 'var(--sem-allow-border)' : 'var(--sem-block-border)'}`,
        }}
      >
        <div className="flex items-center gap-2.5">
          {chainCheck.valid ? (
            <AttestedSealIcon className="h-4 w-4" style={{ color: 'var(--sem-allow-fg)' }} />
          ) : (
            <BoundaryAlertIcon className="h-4 w-4" style={{ color: 'var(--sem-block-fg)' }} />
          )}
          <div className="text-[12.5px]">
            <strong style={{ color: chainCheck.valid ? 'var(--sem-allow-fg)' : 'var(--sem-block-fg)' }}>
              {chainCheck.valid ? 'SHA-256 Hash Chain Verified' : `Hash Chain Broken at #${chainCheck.firstBrokenSeq}`}
            </strong>
            <span className="ml-2 font-mono-tabular text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              ({chainCheck.checkedCount} entries · Tamper-evident application storage)
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <PrimaryButton variant="secondary" size="sm" onClick={async () => setChainCheck(await onVerifyChain())}>
            Verify Hash Chain
          </PrimaryButton>
          <PrimaryButton variant="secondary" size="sm" onClick={() => handleExport('JSON')}>
            <Download className="h-3.5 w-3.5" />
            JSON
          </PrimaryButton>
          <PrimaryButton variant="secondary" size="sm" onClick={() => handleExport('CSV')}>
            <Download className="h-3.5 w-3.5" />
            CSV
          </PrimaryButton>
        </div>
      </div>

      <SectionCard
        title="Evidence Ledger — Attributable Decision Timeline"
        actions={
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />
            <PillInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search key, correlationId, event..."
              className="pl-9 w-full rounded-full"
            />
          </div>
        }
      >
        {filtered.length === 0 ? (
          <EmptyState
            title="No Ledger Entries Recorded"
            description="Every policy publication, governed action request, approval decision, and execution verification will appear here in a SHA-256 hash chain."
          />
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                <th className="py-2.5 pr-3 font-medium">Seq</th>
                <th className="py-2.5 pr-3 font-medium">Event Type</th>
                <th className="py-2.5 pr-3 font-medium">Actor</th>
                <th className="py-2.5 pr-3 font-medium">Target</th>
                <th className="py-2.5 pr-3 font-medium">Verdict</th>
                <th className="py-2.5 pr-3 font-medium">Entry Hash</th>
                <th className="py-2.5 text-right font-medium">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {filtered.map((entry) => (
                <tr key={entry.id} onClick={() => setSelected(entry)} className="cursor-pointer transition-colors hover:bg-white/[0.02]">
                  <td className="py-3 pr-3 font-mono-tabular" style={{ color: 'var(--text-muted)' }}>#{entry.seq}</td>
                  <td className="py-3 pr-3">
                    <span className="rounded-full px-3 py-0.5 font-mono-tabular text-[11px]" style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-subtle)' }}>
                      {entry.eventType}
                    </span>
                  </td>
                  <td className="py-3 pr-3">
                    <span>{entry.actorDisplayName}</span>
                    <span className="ml-1.5 font-mono-tabular text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                      [{entry.actorType}]
                    </span>
                  </td>
                  <td className="py-3 pr-3 font-mono-tabular" style={{ color: 'var(--accent)' }}>
                    {entry.targetExternalKey ?? '—'}
                  </td>
                  <td className="py-3 pr-3">{entry.verdict ? <VerdictPill verdict={entry.verdict} /> : '—'}</td>
                  <td className="py-3 pr-3" onClick={(e) => e.stopPropagation()}>
                    <FingerprintChip hash={entry.entryHash} />
                  </td>
                  <td className="py-3 text-right font-mono-tabular text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {formatRelativeTime(entry.createdAt)}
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
        title={selected ? `Ledger Entry #${selected.seq} — ${selected.eventType}` : ''}
        subtitle={selected ? `Correlation: ${selected.correlationId}` : undefined}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="space-y-3.5 text-[12px]">
            <div className="flex flex-wrap gap-2">
              <FingerprintChip label="Entry" hash={selected.entryHash} />
              <FingerprintChip label="Prev" hash={selected.prevHash} />
              {selected.evidenceFingerprint && <FingerprintChip label="Evidence" hash={selected.evidenceFingerprint} />}
            </div>
            <pre
              className="overflow-x-auto rounded-2xl p-3.5 text-[11px] font-mono-tabular"
              style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-subtle)' }}
            >
              {JSON.stringify(selected, null, 2)}
            </pre>
          </div>
        )}
      </SideDrawer>
    </div>
  );
}
