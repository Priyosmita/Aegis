import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, ChevronRight, RefreshCw } from 'lucide-react';
import { BifurcateIcon } from '@/components/Icons';
import type { ActionRequest, BootstrapContext, GraphNode, IntegrityFinding, LedgerEntry, OverviewMetrics } from '@shared/types';
import type { NavPageId } from '@/hooks/useWorkspaceTabs';
import {
  EmptyState,
  FingerprintChip,
  PrimaryButton,
  SegmentedPills,
  StatusPill,
  VerdictPill,
  formatRelativeTime,
} from '@/components/Primitives';

function buildSmoothBezierPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export function OverviewPage({
  bootstrap,
  metrics,
  nodes,
  findings,
  actionRequests,
  ledger,
  timeframe = 'WK',
  onChangeTimeframe,
  onNavigate,
  onOpenNewSimTab,
  onQuickSyncJira,
}: {
  bootstrap: BootstrapContext;
  metrics: OverviewMetrics;
  nodes: GraphNode[];
  findings: IntegrityFinding[];
  actionRequests: ActionRequest[];
  ledger: LedgerEntry[];
  timeframe?: 'DAY' | 'WK' | 'MO';
  onChangeTimeframe: (tf: 'DAY' | 'WK' | 'MO') => void;
  onNavigate: (page: NavPageId) => void;
  onOpenNewSimTab: (issueKey: string) => void;
  onQuickSyncJira: () => Promise<void>;
}) {
  const [syncing, setSyncing] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number>(6);
  const [hoverTick, setHoverTick] = useState<number | null>(null);

  const primaryNode = nodes[0];
  const hasDrift = metrics.openCriticalFindings > 0 || metrics.staleApprovals > 0;

  // Build real telemetry curve directly from live Evidence Ledger timestamps (zero fake numbers)
  const series = useMemo(() => {
    const bucketCount = 7;
    const now = Date.now();
    const bucketMs =
      timeframe === 'DAY' ? 4 * 3600_000 : timeframe === 'WK' ? 24 * 3600_000 : 5 * 24 * 3600_000;

    return Array.from({ length: bucketCount }).map((_, idx) => {
      const offset = bucketCount - 1 - idx;
      const end = now - offset * bucketMs;
      const start = end - bucketMs;
      const inBucket = ledger.filter((e) => {
        const t = Date.parse(e.createdAt);
        return !Number.isNaN(t) && t >= start && t <= end;
      });
      const blocked = inBucket.filter((e) => e.verdict === 'BLOCK' || e.eventType === 'EXECUTION_BLOCKED').length;
      const label =
        idx === bucketCount - 1
          ? 'Now'
          : new Date(end).toLocaleDateString(undefined, timeframe === 'DAY' ? { hour: '2-digit' } : { month: 'short', day: 'numeric' });
      return { label, evals: inBucket.length, blocked };
    });
  }, [ledger, timeframe]);

  const maxVal = Math.max(4, ...series.map((s) => s.evals)) * 1.25;
  const W = 520;
  const H = 165;
  const padX = 18;
  const padY = 18;

  const evalPts = series.map((s, i) => ({
    x: padX + (i * (W - padX * 2)) / (series.length - 1),
    y: H - padY - (s.evals / maxVal) * (H - padY * 2),
  }));

  const evalPath = buildSmoothBezierPath(evalPts);
  const areaPath = `${evalPath} L ${evalPts[evalPts.length - 1].x} ${H} L ${evalPts[0].x} ${H} Z`;
  const activePoint = evalPts[hoverIdx] ?? evalPts[evalPts.length - 1];
  const activeDatum = series[hoverIdx] ?? series[series.length - 1];

  // Real integrity score computed from live findings, stale approvals & chain validity
  const integrityScore = !metrics.ledgerChainValid
    ? 0
    : Math.max(0, 100 - metrics.openCriticalFindings * 25 - metrics.staleApprovals * 20);
  const activeTickIndex = Math.round((integrityScore / 100) * 35);
  const firstName = bootstrap.callerDisplayName.split(' ')[0] || 'Operator';

  // Real Cross-Project health computed from live synced Jira nodes
  const projectBars = useMemo(() => {
    const grouped = new Map<string, { total: number; done: number }>();
    for (const n of nodes) {
      const key = n.projectKey ?? 'OTHER';
      const entry = grouped.get(key) ?? { total: 0, done: 0 };
      entry.total += 1;
      if (n.statusCategory === 'done') entry.done += 1;
      grouped.set(key, entry);
    }
    return Array.from(grouped.entries())
      .slice(0, 5)
      .map(([key, stat]) => ({
        key,
        label: key,
        total: stat.total,
        pct: stat.total > 0 ? Math.round((stat.done / stat.total) * 100) : 0,
      }));
  }, [nodes]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
            <span>Welcome back, {firstName}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: hasDrift ? '#fb7185' : '#4ade80' }}>
              <span
                className="h-2 w-2 rounded-full dot-pulse"
                style={{ backgroundColor: hasDrift ? '#fb7185' : '#4ade80' }}
              />
              {hasDrift ? 'Commitment Drift Active' : nodes.length === 0 ? 'Ready to Sync Jira' : 'All Commitments Valid'}
            </span>
          </div>
          <h2 className="mt-1 text-[22px] sm:text-[26px] font-semibold tracking-tight leading-tight">
            Governance Overview
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <PrimaryButton
            variant="secondary"
            size="sm"
            disabled={syncing}
            onClick={async () => {
              setSyncing(true);
              try {
                await onQuickSyncJira();
              } finally {
                setSyncing(false);
              }
            }}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing Jira...' : 'Sync Live Jira'}
          </PrimaryButton>
          {primaryNode && (
            <PrimaryButton variant="primary" size="sm" onClick={() => onOpenNewSimTab(primaryNode.externalKey)}>
              <BifurcateIcon className="h-3.5 w-3.5" />
              Simulate {primaryNode.externalKey}
            </PrimaryButton>
          )}
        </div>
      </div>

      {/* ROW 1: Asymmetric Bento Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
        {/* Card 1: Integrity Sphere */}
        <motion.div
          whileHover={{ y: -2 }}
          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
          className="bento-card relative flex flex-col justify-between overflow-hidden p-4 sm:p-5 md:col-span-1 lg:col-span-3 min-h-[240px] sm:min-h-[265px] min-w-0"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-1/2 h-56 w-[140%] -translate-x-1/2 rounded-[100%]"
            style={{
              background: hasDrift
                ? 'radial-gradient(closest-side, rgba(245, 158, 11, 0.36), rgba(251, 113, 133, 0.14), transparent)'
                : 'radial-gradient(closest-side, rgba(74, 222, 128, 0.28), rgba(196, 181, 253, 0.12), transparent)',
              borderTop: `1px solid ${hasDrift ? 'rgba(251, 146, 60, 0.45)' : 'rgba(74, 222, 128, 0.4)'}`,
            }}
          />

          <div className="relative z-10 flex items-center justify-between">
            <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              Governance Integrity
            </span>
            <span className="font-mono-tabular text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {primaryNode?.externalKey ?? 'LIVE'}
            </span>
          </div>

          <div className="relative z-10 my-3">
            <div className="text-[44px] font-light tracking-tight font-mono-tabular leading-none">
              {integrityScore}
              <span className="text-[22px]" style={{ color: 'var(--text-muted)' }}>%</span>
            </div>
            <div className="mt-2 flex items-center gap-2 text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
              <span>Policies: {metrics.publishedPolicies}</span>
              <span>·</span>
              <span>Chain: {metrics.ledgerChainValid ? 'Verified' : 'Alert'}</span>
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between text-[11.5px]">
            <span style={{ color: hasDrift ? '#fbbf24' : '#4ade80' }}>
              {hasDrift
                ? `${metrics.staleApprovals} stale · ${metrics.openCriticalFindings} critical`
                : nodes.length === 0
                  ? 'Click Sync Live Jira to load graph'
                  : `${nodes.length} Jira issues synced`}
            </span>
            {primaryNode && (
              <button
                type="button"
                onClick={() => onOpenNewSimTab(primaryNode.externalKey)}
                className="flex h-7 w-7 items-center justify-center rounded-full cursor-pointer transition-colors hover:bg-white/10"
                style={{ backgroundColor: 'var(--bg-inset)' }}
                title={`Open ${primaryNode.externalKey} in Butterfly`}
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </motion.div>

        {/* Card 2: Real Evidence Ledger Telemetry Wave Chart */}
        <div className="bento-card relative flex flex-col justify-between overflow-hidden p-4 sm:p-5 md:col-span-2 lg:col-span-6 min-h-[250px] sm:min-h-[265px] min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[13.5px] font-semibold">Live Governance Evaluations & Drift Guard</div>
              <div className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                Computed from hash-chained Evidence Ledger · Hover curve to inspect
              </div>
            </div>
            <SegmentedPills
              layoutGroupId="overview-tf-pills"
              value={timeframe}
              onChange={onChangeTimeframe}
              options={[
                { value: 'DAY', label: 'DAY' },
                { value: 'WK', label: 'WK' },
                { value: 'MO', label: 'MO' },
              ]}
            />
          </div>

          <div className="relative mt-3 w-full">
            <svg viewBox={`0 0 ${W} ${H}`} className="h-44 w-full overflow-visible">
              <defs>
                <linearGradient id="aegisLavenderFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#c4b5fd" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {evalPts.map((pt, idx) => (
                <line
                  key={idx}
                  x1={pt.x}
                  y1={padY}
                  x2={pt.x}
                  y2={H - padY}
                  stroke="var(--border-subtle)"
                  strokeDasharray="2 3"
                />
              ))}

              <path d={areaPath} fill="url(#aegisLavenderFill)" />
              <path d={evalPath} fill="none" stroke="#c4b5fd" strokeWidth="2.5" strokeLinecap="round" />

              <line
                x1={activePoint.x}
                y1={padY - 4}
                x2={activePoint.x}
                y2={H - padY}
                stroke="#c4b5fd"
                strokeWidth="1.2"
                strokeOpacity="0.7"
              />
              <circle cx={activePoint.x} cy={activePoint.y} r="5" fill="var(--bg-surface)" stroke="#c4b5fd" strokeWidth="2.5" />

              {evalPts.map((pt, idx) => (
                <rect
                  key={idx}
                  x={pt.x - W / (series.length * 2)}
                  y={0}
                  width={W / series.length}
                  height={H}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverIdx(idx)}
                />
              ))}
            </svg>

            <div
              className="pointer-events-none absolute top-1 rounded-2xl px-3 py-1.5 text-[11px] font-mono-tabular transition-all duration-150"
              style={{
                left: `clamp(8px, calc(${(activePoint.x / W) * 100}% - 58px), calc(100% - 130px))`,
                backgroundColor: 'var(--bg-inset)',
                border: '1px solid var(--border-strong)',
                boxShadow: '0 8px 20px rgba(0,0,0,0.45)',
              }}
            >
              <div className="font-semibold" style={{ color: 'var(--accent)' }}>
                {activeDatum.label} · {activeDatum.evals} events
              </div>
              <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                Blocked: {activeDatum.blocked}
              </div>
            </div>

            <div className="mt-1 flex justify-between px-2 text-[10.5px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
              {series.map((s) => (
                <span key={s.label}>{s.label}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Card 3: Live Radar Alerts */}
        <div className="bento-card flex flex-col justify-between p-4 sm:p-5 md:col-span-2 lg:col-span-3 min-h-[240px] sm:min-h-[265px] min-w-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[13px] font-semibold">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: metrics.openTotalFindings > 0 ? '#fb7185' : '#4ade80' }}
              />
              <span>Radar Alerts</span>
              <span className="font-mono-tabular text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {metrics.openTotalFindings}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('radar')}
              className="rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}
            >
              ALL
            </button>
          </div>

          <div className="my-3 flex-1 divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {findings.length === 0 ? (
              <div className="py-4 text-[12px]" style={{ color: 'var(--text-muted)' }}>
                No active Integrity Radar findings. Drift alerts appear here automatically when linked Jira issues change status.
              </div>
            ) : (
              findings.slice(0, 3).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onNavigate('radar')}
                  className="flex w-full items-center justify-between py-2.5 text-left cursor-pointer"
                >
                  <div className="min-w-0 pr-2">
                    <div className="truncate text-[12px] font-semibold" style={{ color: 'var(--sem-block-fg)' }}>
                      {f.summary}
                    </div>
                    <div className="truncate text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {f.targetExternalKey} · {formatRelativeTime(f.lastSeenAt)}
                    </div>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                </button>
              ))
            )}
          </div>

          <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
            <span>Pending Approvals: <strong style={{ color: 'var(--text-primary)' }}>{metrics.pendingApprovals}</strong></span>
            <span>Stale: <strong style={{ color: metrics.staleApprovals > 0 ? '#fb7185' : 'var(--text-primary)' }}>{metrics.staleApprovals}</strong></span>
          </div>
        </div>
      </div>

      {/* ROW 2: Bottom Bento Pair */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="bento-card flex flex-col justify-between p-4 sm:p-5 lg:col-span-7 min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              Execution Safety Posture & Evidence Freshness
            </span>
            <button
              type="button"
              onClick={() => onNavigate('gateway')}
              className="rounded-full px-3 py-1 text-[10.5px] font-mono-tabular font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}
            >
              GATEWAY
            </button>
          </div>

          <div className="my-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-baseline gap-3">
              <span className="text-[38px] font-light font-mono-tabular leading-none">
                {metrics.ledgerCount}
              </span>
              <div className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                <div>Hash-chained ledger proofs</div>
                <div style={{ color: metrics.ledgerChainValid ? 'var(--sem-allow-fg)' : 'var(--sem-block-fg)' }}>
                  {metrics.ledgerChainValid ? 'SHA-256 chain integrity valid' : 'Hash chain verification alert'}
                </div>
              </div>
            </div>

            <div className="text-right text-[11px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
              <div>BRIDGE <strong style={{ color: 'var(--text-primary)' }}>{bootstrap.bridgeMode}</strong></div>
              <div>LOGIC <strong style={{ color: 'var(--accent)' }}>KLEENE 3VL</strong></div>
            </div>
          </div>

          <div className="flex h-12 items-end justify-between gap-1 pt-2" onMouseLeave={() => setHoverTick(null)}>
            {Array.from({ length: 36 }).map((_, i) => {
              const lit = i <= activeTickIndex;
              const isMarker = i === activeTickIndex;
              const isHovered = hoverTick === i;
              const barColor = !lit ? 'var(--border-strong)' : hasDrift ? '#fb923c' : '#c4b5fd';
              return (
                <div
                  key={i}
                  onMouseEnter={() => setHoverTick(i)}
                  className="flex flex-1 flex-col items-center justify-end h-full cursor-pointer"
                >
                  <div
                    className="w-[3px] rounded-full transition-all duration-150"
                    style={{
                      height: isMarker || isHovered ? '100%' : lit ? '72%' : '48%',
                      backgroundColor: barColor,
                      opacity: lit ? 0.95 : 0.32,
                      boxShadow: isMarker ? `0 0 12px ${barColor}` : 'none',
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="bento-card flex flex-col justify-between p-4 sm:p-5 lg:col-span-5 min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              Synced Jira Project Completion
            </span>
            <span
              className="rounded-full px-2.5 py-0.5 text-[10.5px] font-mono-tabular font-semibold"
              style={{
                backgroundColor: nodes.length > 0 ? 'var(--sem-allow-bg)' : 'var(--bg-inset)',
                color: nodes.length > 0 ? 'var(--sem-allow-fg)' : 'var(--text-muted)',
              }}
            >
              {nodes.length} NODES
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            {projectBars.length === 0 ? (
              <div className="py-4 text-[12px]" style={{ color: 'var(--text-muted)' }}>
                No Jira projects synced yet. Click <strong>Sync Live Jira</strong> above to pull real projects and issues.
              </div>
            ) : (
              projectBars.map((bar) => (
                <div key={bar.key} className="grid grid-cols-12 items-center gap-2 text-[11.5px]">
                  <span className="col-span-4 truncate font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
                    {bar.label} ({bar.total})
                  </span>
                  <div className="col-span-6 h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg-inset)' }}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${bar.pct}%` }}
                      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: bar.pct < 50 ? '#fb7185' : '#60a5fa' }}
                    />
                  </div>
                  <span className="col-span-2 text-right font-mono-tabular text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {bar.pct}%
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* ROW 3: Recent Live Governance Ledger */}
      <div className="bento-card p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[14px] font-semibold">Recent Governance Ledger & Active Requests</h3>
            <p className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
              Click any target issue to spawn a dedicated Butterfly simulation tab
            </p>
          </div>
          <div className="flex items-center gap-2">
            <PrimaryButton variant="secondary" size="sm" onClick={() => onNavigate('gateway')}>
              Action Gateway ({actionRequests.length})
            </PrimaryButton>
            <PrimaryButton variant="secondary" size="sm" onClick={() => onNavigate('ledger')}>
              Evidence Ledger
            </PrimaryButton>
          </div>
        </div>

        {metrics.recentLedger.length === 0 ? (
          <EmptyState
            title="No Ledger Events Yet"
            description="Create a policy, run a governed action, or approve a transition to record SHA-256 hash-chained ledger entries."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[12px]">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                  <th className="py-2.5 pr-3 font-medium">Actor</th>
                  <th className="py-2.5 pr-3 font-medium">Operation</th>
                  <th className="py-2.5 pr-3 font-medium">Target</th>
                  <th className="py-2.5 pr-3 font-medium">Proof Hash</th>
                  <th className="py-2.5 pr-3 font-medium">Verdict</th>
                  <th className="py-2.5 text-right font-medium">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {metrics.recentLedger.map((entry) => (
                  <tr key={entry.id} className="transition-colors hover:bg-white/[0.02]">
                    <td className="py-3 pr-3 font-medium">{entry.actorDisplayName}</td>
                    <td className="py-3 pr-3">
                      <span
                        className="inline-flex rounded-full px-3 py-0.5 text-[11px] font-mono-tabular"
                        style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}
                      >
                        {entry.eventType}
                      </span>
                    </td>
                    <td className="py-3 pr-3">
                      {entry.targetExternalKey ? (
                        <button
                          type="button"
                          onClick={() => onOpenNewSimTab(entry.targetExternalKey!)}
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono-tabular text-[11.5px] font-semibold cursor-pointer hover:underline"
                          style={{ color: 'var(--accent)', backgroundColor: 'var(--accent-bg)' }}
                        >
                          {entry.targetExternalKey}
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>
                    <td className="py-3 pr-3">
                      <FingerprintChip hash={entry.entryHash} />
                    </td>
                    <td className="py-3 pr-3">
                      {entry.verdict ? <VerdictPill verdict={entry.verdict} /> : <StatusPill status="RECORDED" />}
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
      </div>
    </div>
  );
}
