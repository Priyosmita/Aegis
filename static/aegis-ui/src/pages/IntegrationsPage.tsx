import React from 'react';
import { CheckCircle2, Info, Layers, Shield } from 'lucide-react';
import type { ProjectCoverage } from '@shared/types';
import { CoverageTierBadge, SectionCard, formatRelativeTime } from '@/components/Primitives';

const PLATFORM_CAPABILITIES = [
  { surface: 'AEGIS Action Gateway (UI, Rovo Guardian, rovo:mcp)', tier: 'PREVENTIVE' as const, note: 'Synchronous live Jira evidence revalidation before transition execution.' },
  { surface: 'Jira Product Triggers & Scheduled Reconciliation', tier: 'DETECTIVE' as const, note: 'Asynchronous, at-least-once event observation; invalidates stale approvals.' },
  { surface: 'Butterfly Counterfactual Simulation & Remediation Planner', tier: 'ADVISORY' as const, note: 'Zero-mutation multi-hop impact analysis and prerequisite search.' },
  { surface: 'Jira Workflow Validator (Forge Preview — P1 Optional)', tier: 'PREVENTIVE' as const, note: 'Blocks direct Jira UI transitions only on explicitly configured workflows.' },
  { surface: 'Direct Unmanaged Jira REST API Calls / External Scripts', tier: 'UNSUPPORTED' as const, note: 'Forge does not expose a global API proxy; honestly disclosed here.' },
];

export function IntegrationsPage({ coverage }: { coverage: ProjectCoverage[] }) {
  return (
    <div className="space-y-4">
      {/* Four-Tier Enforcement Matrix */}
      <SectionCard
        title="Four-Tier Governance Coverage Model (ADR-004)"
        subtitle="Explicit disclosure of what AEGIS prevents synchronously, detects asynchronously, advises on, and cannot intercept."
      >
        <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
          {PLATFORM_CAPABILITIES.map((cap) => (
            <div key={cap.surface} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[12px]">
              <div>
                <div className="font-medium">{cap.surface}</div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{cap.note}</div>
              </div>
              <CoverageTierBadge tier={cap.tier} />
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Per-Project Coverage Map */}
      <SectionCard
        title="Resource Coverage Map by Jira Project"
        subtitle="Verified governance posture across MeridianPay projects."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                <th className="py-2 pr-3 font-medium">Project</th>
                <th className="py-2 pr-3 font-medium">Synced Nodes</th>
                <th className="py-2 pr-3 font-medium">Active Policies</th>
                <th className="py-2 pr-3 font-medium">Gateway Tier</th>
                <th className="py-2 pr-3 font-medium">Radar Tier</th>
                <th className="py-2 pr-3 font-medium">Workflow Validator</th>
                <th className="py-2 pr-3 font-medium">Confluence Policy</th>
                <th className="py-2 text-right font-medium">Last Sync</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {coverage.map((c) => (
                <tr key={c.projectKey}>
                  <td className="py-2.5 pr-3">
                    <span className="font-mono-tabular font-semibold">{c.projectKey}</span>
                    <span className="ml-2" style={{ color: 'var(--text-secondary)' }}>{c.projectName}</span>
                  </td>
                  <td className="py-2.5 pr-3 font-mono-tabular">{c.syncedNodes}</td>
                  <td className="py-2.5 pr-3 font-mono-tabular">{c.activePolicies}</td>
                  <td className="py-2.5 pr-3"><CoverageTierBadge tier={c.gatewayTier} /></td>
                  <td className="py-2.5 pr-3"><CoverageTierBadge tier={c.radarTier} /></td>
                  <td className="py-2.5 pr-3 font-mono-tabular text-[11px]">
                    {c.workflowValidatorActive ? (
                      <span style={{ color: 'var(--sem-allow-fg)' }}>Attached (P1)</span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>Not attached</span>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 font-mono-tabular text-[11px]">
                    {c.confluenceLinked ? (
                      <span style={{ color: 'var(--sem-allow-fg)' }}>Linked (REST v2)</span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>Standalone</span>
                    )}
                  </td>
                  <td className="py-2.5 text-right font-mono-tabular text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {formatRelativeTime(c.lastSyncedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
