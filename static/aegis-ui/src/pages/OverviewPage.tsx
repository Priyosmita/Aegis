import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Plus,
} from 'lucide-react';
import { BifurcateIcon } from '@/components/Icons';
import type { ActionRequest, BootstrapContext, GraphNode, IntegrityFinding, OverviewMetrics } from '@shared/types';
import type { NavPageId } from '@/hooks/useWorkspaceTabs';
import {
  FingerprintChip,
  PrimaryButton,
  SegmentedPills,
  StatusPill,
  VerdictPill,
  formatRelativeTime,
} from '@/components/Primitives';

const TELEMETRY_SERIES: Record<'DAY' | 'WK' | 'MO', Array<{ label: string; evals: number; baseline: number; blocked: number }>> = {
  DAY: [
    { label: '08:00', evals: 34, baseline: 28, blocked: 0 },
    { label: '10:00', evals: 52, baseline: 40, blocked: 1 },
    { label: '12:00', evals: 48, baseline: 44, blocked: 0 },
    { label: '14:00', evals: 74, baseline: 51, blocked: 2 },
    { label: '16:00', evals: 63, baseline: 58, blocked: 1 },
    { label: '18:00', evals: 88, baseline: 64, blocked: 2 },
    { label: 'Now', evals: 94, baseline: 70, blocked: 1 },
  ],
  WK: [
    { label: 'Mon', evals: 210, baseline: 180, blocked: 2 },
    { label: 'Tue', evals: 280, baseline: 220, blocked: 4 },
    { label: 'Wed', evals: 245, baseline: 250, blocked: 1 },
    { label: 'Thu', evals: 360, baseline: 270, blocked: 5 },
    { label: 'Fri', evals: 325, baseline: 295, blocked: 3 },
    { label: 'Sat', evals: 410, baseline: 315, blocked: 6 },
    { label: 'Sun', evals: 455, baseline: 340, blocked: 4 },
  ],
  MO: [
    { label: 'W1', evals: 940, baseline: 810, blocked: 9 },
    { label: 'W2', evals: 1210, baseline: 980, blocked: 14 },
    { label: 'W3', evals: 1140, baseline: 1090, blocked: 11 },
    { label: 'W4', evals: 1580, baseline: 1240, blocked: 18 },
    { label: 'W5', evals: 1740, baseline: 1390, blocked: 15 },
    { label: 'W6', evals: 1690, baseline: 1460, blocked: 12 },
    { label: 'Curr', evals: 1920, baseline: 1580, blocked: 19 },
  ],
};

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
  timeframe = 'WK',
  onChangeTimeframe,
  onNavigate,
  onOpenNewSimTab,
  onSimulateDependencyFlip,
}: {
  bootstrap: BootstrapContext;
  metrics: OverviewMetrics;
  nodes: GraphNode[];
  findings: IntegrityFinding[];
  actionRequests: ActionRequest[];
  timeframe?: 'DAY' | 'WK' | 'MO';
  onChangeTimeframe: (tf: 'DAY' | 'WK' | 'MO') => void;
  onNavigate: (page: NavPageId) => void;
  onOpenNewSimTab: (issueKey: string) => void;
  onSimulateDependencyFlip: (key: string, statusName: string, category: 'indeterminate' | 'done') => void;
}) {
  const sec42 = nodes.find((n) => n.externalKey === 'SEC-42');
  const rel101 = nodes.find((n) => n.externalKey === 'REL-101');
  const hasDrift = metrics.openCriticalFindings > 0 || metrics.staleApprovals > 0 || sec42?.statusCategory !== 'done';

  const series = TELEMETRY_SERIES[timeframe];
  const [hoverIdx, setHoverIdx] = useState<number>(series.length - 2);
  const [hoverTick, setHoverTick] = useState<number | null>(null);

  const maxVal = Math.max(...series.map((s) => Math.max(s.evals, s.baseline))) * 1.15;
  const W = 520;
  const H = 165;
  const padX = 18;
  const padY = 18;

  const evalPts = series.map((s, i) => ({
    x: padX + (i * (W - padX * 2)) / (series.length - 1),
    y: H - padY - (s.evals / maxVal) * (H - padY * 2),
  }));
  const basePts = series.map((s, i) => ({
    x: padX + (i * (W - padX * 2)) / (series.length - 1),
    y: H - padY - (s.baseline / maxVal) * (H - padY * 2),
  }));

  const evalPath = buildSmoothBezierPath(evalPts);
  const basePath = buildSmoothBezierPath(basePts);
  const areaPath = `${evalPath} L ${evalPts[evalPts.length - 1].x} ${H} L ${evalPts[0].x} ${H} Z`;
  const activePoint = evalPts[hoverIdx] ?? evalPts[evalPts.length - 1];
  const activeDatum = series[hoverIdx] ?? series[series.length - 1];

  const integrityScore = hasDrift ? 58 : 100;
  const activeTickIndex = Math.round((integrityScore / 100) * 35);
  const firstName = bootstrap.callerDisplayName.split(' ')[0];

  const projectBars = [
    { key: 'REL', label: 'Release Mgmt', count: 96 },
    { key: 'SEC', label: 'Security Gates', count: sec42?.statusCategory === 'done' ? 100 : 42 },
    { key: 'PAY', label: 'Payment Core', count: 92 },
    { key: 'QA', label: 'QA Chaos Suite', count: 100 },
    { key: 'INFRA', label: 'Cloud KMS', count: 88 },
  ];

  return (
    <div className="space-y-5">
      {/* Top Greeting & Quick Parallel Tab Spawner Bar */}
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
              {hasDrift ? 'Commitment Drift Active' : 'All Commitments Valid'}
            </span>
          </div>
          <h2 className="mt-1 text-[22px] sm:text-[26px] font-semibold tracking-tight leading-tight">
            Governance Overview
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {sec42 && sec42.statusCategory === 'done' ? (
            <PrimaryButton
              variant="danger"
              size="sm"
              onClick={() => onSimulateDependencyFlip('SEC-42', 'Reopened', 'indeterminate')}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Reopen SEC-42 (Trigger Drift)
            </PrimaryButton>
          ) : (
            <PrimaryButton
              variant="accent"
              size="sm"
              onClick={() => onSimulateDependencyFlip('SEC-42', 'Done', 'done')}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Resolve SEC-42 → Done
            </PrimaryButton>
          )}
          <PrimaryButton variant="secondary" size="sm" onClick={() => onOpenNewSimTab('INC-77')}>
            <Plus className="h-3.5 w-3.5" />
            Tab: Sim INC-77
          </PrimaryButton>
          <PrimaryButton variant="primary" size="sm" onClick={() => onOpenNewSimTab('REL-101')}>
            <BifurcateIcon className="h-3.5 w-3.5" />
            Tab: Sim REL-101
          </PrimaryButton>
        </div>
      </div>

      {/* ROW 1: Image-1 & Image-2 Asymmetric Bento Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
        {/* Card 1: Image-1 Horizon Glow Integrity Sphere Card (col-span-3) */}
        <motion.div
          whileHover={{ y: -2 }}
          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
          className="bento-card relative flex flex-col justify-between overflow-hidden p-4 sm:p-5 md:col-span-1 lg:col-span-3 min-h-[240px] sm:min-h-[265px] min-w-0"
        >
          {/* Glowing Horizon Dome (Image 1 middle card signature) */}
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
              Release Integrity
            </span>
            <span className="font-mono-tabular text-[11px]" style={{ color: 'var(--text-muted)' }}>
              REL-101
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
              {hasDrift ? 'SEC-42 reopened — approval stale' : `${rel101?.statusName ?? 'Ready'} · Safe to review`}
            </span>
            <button
              type="button"
              onClick={() => onOpenNewSimTab('REL-101')}
              className="flex h-7 w-7 items-center justify-center rounded-full cursor-pointer transition-colors hover:bg-white/10"
              style={{ backgroundColor: 'var(--bg-inset)' }}
              title="Open REL-101 in new Butterfly tab"
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </motion.div>

        {/* Card 2: Image-2 Smooth Bezier Governance Telemetry Wave Chart (col-span-6) */}
        <div className="bento-card relative flex flex-col justify-between overflow-hidden p-4 sm:p-5 md:col-span-2 lg:col-span-6 min-h-[250px] sm:min-h-[265px] min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[13.5px] font-semibold">Governance Evaluations & Drift Guard</div>
              <div className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                Deterministic policy checks vs baseline · Hover curve to inspect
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

          {/* Interactive SVG Bezier Chart */}
          <div className="relative mt-3 w-full">
            <svg viewBox={`0 0 ${W} ${H}`} className="h-44 w-full overflow-visible">
              <defs>
                <linearGradient id="aegisLavenderFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#c4b5fd" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Subtle Vertical Striation Grid (Image 2 style) */}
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

              {/* Area + Dashed Baseline + Smooth Periwinkle Curve */}
              <path d={areaPath} fill="url(#aegisLavenderFill)" />
              <path
                d={basePath}
                fill="none"
                stroke="rgba(148, 163, 184, 0.45)"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <path
                d={evalPath}
                fill="none"
                stroke="#c4b5fd"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Active Vertical Crosshair & Glowing Point */}
              <line
                x1={activePoint.x}
                y1={padY - 4}
                x2={activePoint.x}
                y2={H - padY}
                stroke="#c4b5fd"
                strokeWidth="1.2"
                strokeOpacity="0.7"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r="5"
                fill="var(--bg-surface)"
                stroke="#c4b5fd"
                strokeWidth="2.5"
              />

              {/* Invisible Hit Columns for Fast Smooth Scrubbing */}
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

            {/* Image-2 Floating Dark Pill Tooltip */}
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
                {activeDatum.label} · {activeDatum.evals} checks
              </div>
              <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                Blocked drift: {activeDatum.blocked + metrics.blockedExecutions24h}
              </div>
            </div>

            <div className="mt-1 flex justify-between px-2 text-[10.5px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
              {series.map((s) => (
                <span key={s.label}>{s.label}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Card 3: Image-1 Live Alerts & Findings Stack (col-span-3) */}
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
              <>
                {[
                  { title: 'POL-SEC-001 Active', sub: 'All SEC blockers Done (verified)', page: 'policies' as NavPageId },
                  { title: 'POL-SOD-001 Enforced', sub: 'Independent reviewer required', page: 'approvals' as NavPageId },
                  { title: 'INC-77 Restricted Guard', sub: 'Fail-closed UNKNOWN active', page: 'simulation' as NavPageId },
                ].map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => onNavigate(item.page)}
                    className="flex w-full items-center justify-between py-2.5 text-left cursor-pointer group"
                  >
                    <div>
                      <div className="text-[12px] font-medium group-hover:underline">{item.title}</div>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{item.sub}</div>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 opacity-50" />
                  </button>
                ))}
              </>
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

      {/* ROW 2: Image-1 Bottom Bento Pair (Tick-Bar Gauge + Project Coverage Micro-Bars) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Card 4: Image-1 Vertical Tick-Bar Threshold Gauge (col-span-7) */}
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
                <div style={{ color: 'var(--sem-allow-fg)' }}>SHA-256 chain integrity valid</div>
              </div>
            </div>

            <div className="text-right text-[11px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
              <div>TIER <strong style={{ color: 'var(--text-primary)' }}>PREVENTIVE</strong></div>
              <div>LOGIC <strong style={{ color: 'var(--accent)' }}>KLEENE 3VL</strong></div>
            </div>
          </div>

          {/* 36 Interactive Illuminated Vertical Tick Bars (Image 1 Thermostat style) */}
          <div
            className="flex h-12 items-end justify-between gap-1 pt-2"
            onMouseLeave={() => setHoverTick(null)}
          >
            {Array.from({ length: 36 }).map((_, i) => {
              const lit = i <= activeTickIndex;
              const isMarker = i === activeTickIndex;
              const isHovered = hoverTick === i;
              const barColor = !lit
                ? 'var(--border-strong)'
                : hasDrift
                  ? '#fb923c'
                  : '#c4b5fd';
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

        {/* Card 5: Image-1 Project Commitment Coverage Micro-Bars (col-span-5) */}
        <div className="bento-card flex flex-col justify-between p-4 sm:p-5 lg:col-span-5 min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              Cross-Project Commitment Health
            </span>
            <span
              className="rounded-full px-2.5 py-0.5 text-[10.5px] font-mono-tabular font-semibold"
              style={{
                backgroundColor: hasDrift ? 'var(--sem-block-bg)' : 'var(--sem-allow-bg)',
                color: hasDrift ? 'var(--sem-block-fg)' : 'var(--sem-allow-fg)',
              }}
            >
              {nodes.length} NODES
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            {projectBars.map((bar) => (
              <div key={bar.key} className="grid grid-cols-12 items-center gap-2 text-[11.5px]">
                <span className="col-span-4 truncate" style={{ color: 'var(--text-secondary)' }}>
                  {bar.label}
                </span>
                <div className="col-span-6 h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg-inset)' }}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${bar.count}%` }}
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    className="h-full rounded-full"
                    style={{
                      backgroundColor: bar.count < 60 ? '#fb7185' : '#60a5fa',
                    }}
                  />
                </div>
                <span className="col-span-2 text-right font-mono-tabular text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {bar.count}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ROW 3: Image-2 Sleek Soft-Pill Recent Decisions & Requests */}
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
                        title="Open in new Butterfly Workspace Tab"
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
      </div>
    </div>
  );
}
