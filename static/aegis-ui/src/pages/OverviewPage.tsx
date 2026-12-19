import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Radar,
  RefreshCw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import type { ActionRequest, GraphNode, OverviewMetrics } from '@shared/types';
import type { NavPageId } from '@/layouts/GlobalAppShell';
import {
  FingerprintChip,
  PrimaryButton,
  SectionCard,
  StatusPill,
  VerdictPill,
  formatRelativeTime,
} from '@/components/Primitives';

export function OverviewPage({
  metrics,
  nodes,
  actionRequests,
  onNavigate,
  onSimulateDependencyFlip,
  onQuickSimulate,
}: {
  metrics: OverviewMetrics;
  nodes: GraphNode[];
  actionRequests: ActionRequest[];
  onNavigate: (page: NavPageId) => void;
  onSimulateDependencyFlip: (key: string, statusName: string, category: 'indeterminate' | 'done') => void;
  onQuickSimulate: (issueKey: string) => void;
}) {
  const sec42 = nodes.find((n) => n.externalKey === 'SEC-42');
  const rel101 = nodes.find((n) => n.externalKey === 'REL-101');

  const kpis = [
    {
      label: 'Open Critical Findings',
      value: metrics.openCriticalFindings,
      sub: `${metrics.openTotalFindings} total open`,
      tone: metrics.openCriticalFindings > 0 ? 'var(--sem-block-fg)' : 'var(--sem-allow-fg)',
      target: 'radar' as NavPageId,
    },
    {
      label: 'Pending Approvals',
      value: metrics.pendingApprovals,
      sub: `${metrics.staleApprovals} stale / invalidated`,
      tone: metrics.staleApprovals > 0 ? 'var(--sem-block-fg)' : metrics.pendingApprovals > 0 ? 'var(--sem-review-fg)' : 'var(--text-primary)',
      target: 'approvals' as NavPageId,
    },
    {
      label: 'Blocked Executions',
      value: metrics.blockedExecutions24h,
      sub: 'Live revalidation & policy gates',
      tone: metrics.blockedExecutions24h > 0 ? 'var(--sem-review-fg)' : 'var(--text-primary)',
      target: 'gateway' as NavPageId,
    },
    {
      label: 'Governed Graph Nodes',
      value: metrics.governedNodes,
      sub: `${metrics.publishedPolicies} published policies`,
      tone: 'var(--text-primary)',
      target: 'graph' as NavPageId,
    },
    {
      label: 'Evidence Ledger Chain',
      value: metrics.ledgerChainValid ? 'VALID' : 'BROKEN',
      sub: `${metrics.ledgerCount} hash-chained records`,
      tone: metrics.ledgerChainValid ? 'var(--sem-allow-fg)' : 'var(--sem-block-fg)',
      target: 'ledger' as NavPageId,
    },
  ];

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => onNavigate(kpi.target)}
            className="rounded-md p-3.5 text-left transition-colors cursor-pointer"
            style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="text-[11px] font-medium uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              {kpi.label}
            </div>
            <div className="mt-1.5 text-[22px] font-semibold font-mono-tabular" style={{ color: kpi.tone }}>
              {kpi.value}
            </div>
            <div className="mt-1 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              {kpi.sub}
            </div>
          </button>
        ))}
      </div>

      {/* MeridianPay Interactive Walkthrough Strip */}
      <SectionCard
        title="MeridianPay Live Governance Scenario (15-Step Flagship Flow)"
        subtitle="Test live approval binding, asynchronous Radar invalidation, synchronous Action Gateway revalidation, and hash-chained accountability."
        actions={
          <div className="flex items-center gap-2">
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
                variant="secondary"
                size="sm"
                onClick={() => onSimulateDependencyFlip('SEC-42', 'Done', 'done')}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Resolve SEC-42 → Done
              </PrimaryButton>
            )}
            <PrimaryButton variant="primary" size="sm" onClick={() => onQuickSimulate('REL-101')}>
              <Activity className="h-3.5 w-3.5" />
              Simulate REL-101
            </PrimaryButton>
          </div>
        }
      >
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded p-3" style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
            <div className="flex items-center justify-between">
              <span className="font-mono-tabular text-[12px] font-semibold">REL-101</span>
              <StatusPill status={rel101?.statusName ?? 'Ready for Approval'} />
            </div>
            <p className="mt-1 text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
              {rel101?.title}
            </p>
          </div>
          <div className="rounded p-3" style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
            <div className="flex items-center justify-between">
              <span className="font-mono-tabular text-[12px] font-semibold">SEC-42</span>
              <StatusPill status={sec42?.statusCategory === 'done' ? 'RESOLVED' : 'OPEN'} />
            </div>
            <p className="mt-1 text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
              {sec42?.title} — <strong>{sec42?.statusName}</strong>
            </p>
          </div>
          <div className="rounded p-3" style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
            <div className="flex items-center justify-between">
              <span className="font-mono-tabular text-[12px] font-semibold">INC-77</span>
              <VerdictPill verdict="UNKNOWN" />
            </div>
            <p className="mt-1 text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
              Linked to redacted SEC-INTERNAL blocker (tests fail-closed Kleene UNKNOWN).
            </p>
          </div>
        </div>
      </SectionCard>

      {/* Two-column Operational Split */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Recent Governed Action Requests */}
        <SectionCard
          title="Recent Action Gateway Requests"
          actions={
            <PrimaryButton variant="ghost" size="sm" onClick={() => onNavigate('gateway')}>
              Open Gateway <ArrowRight className="h-3.5 w-3.5" />
            </PrimaryButton>
          }
        >
          {actionRequests.length === 0 ? (
            <div className="py-6 text-center text-[12px]" style={{ color: 'var(--text-muted)' }}>
              No governed action requests yet. Open <strong>Action Gateway</strong> or <strong>Agents</strong> to submit a release transition request.
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {actionRequests.slice(0, 5).map((req) => (
                <div key={req.id} className="flex items-center justify-between py-2.5 gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular font-semibold text-[12px]">{req.targetExternalKey}</span>
                      <span className="text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
                        → {req.parameters.transitionName}
                      </span>
                      <StatusPill status={req.status} />
                    </div>
                    <p className="mt-0.5 text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                      {req.requesterDisplayName} · {req.actorType} · {formatRelativeTime(req.updatedAt)}
                    </p>
                  </div>
                  <FingerprintChip hash={req.evidenceFingerprint} drifted={req.status === 'STALE'} />
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        {/* Recent Hash-Chained Evidence Ledger */}
        <SectionCard
          title="Recent Evidence Ledger Events"
          actions={
            <PrimaryButton variant="ghost" size="sm" onClick={() => onNavigate('ledger')}>
              Full Ledger <ArrowRight className="h-3.5 w-3.5" />
            </PrimaryButton>
          }
        >
          <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {metrics.recentLedger.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between py-2 gap-3 text-[12px]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      #{entry.seq}
                    </span>
                    <span className="font-mono-tabular font-semibold text-[11.5px]">{entry.eventType}</span>
                    {entry.targetExternalKey && (
                      <span className="font-mono-tabular text-[11px]" style={{ color: 'var(--accent)' }}>
                        {entry.targetExternalKey}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                    {entry.actorDisplayName} · {formatRelativeTime(entry.createdAt)}
                  </p>
                </div>
                {entry.verdict && <VerdictPill verdict={entry.verdict} />}
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
