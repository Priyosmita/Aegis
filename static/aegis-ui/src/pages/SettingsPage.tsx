import React, { useState } from 'react';
import { Database, RefreshCw, RotateCcw, Shield, Users } from 'lucide-react';
import type { BootstrapContext, GovernanceRoleAssignment } from '@shared/types';
import { PrimaryButton, SectionCard, StatusPill } from '@/components/Primitives';

export function SettingsPage({
  bootstrap,
  roleAssignments,
  ledgerCount,
  onResetDemo,
}: {
  bootstrap: BootstrapContext;
  roleAssignments: GovernanceRoleAssignment[];
  ledgerCount: number;
  onResetDemo: () => void;
}) {
  const [retentionDays, setRetentionDays] = useState(365);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      {/* MeridianPay Demo Environment Controls */}
      <SectionCard
        title="MeridianPay Flagship Demo Environment"
        subtitle="Explicitly marked synthetic demonstration dataset for reproducible 15-step end-to-end verification."
        actions={
          <PrimaryButton
            variant="danger"
            size="sm"
            onClick={() => {
              onResetDemo();
              setResetMessage('MeridianPay demo reset cleanly to Step 1 (SEC-42 Done, QA-18 Done, REL-101 Ready for Approval).');
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo to Step 1
          </PrimaryButton>
        }
      >
        <div className="text-[12px] space-y-2" style={{ color: 'var(--text-secondary)' }}>
          <p>
            Projects: <code className="font-mono-tabular">REL</code>, <code className="font-mono-tabular">PAY</code>,{' '}
            <code className="font-mono-tabular">INFRA</code>, <code className="font-mono-tabular">SEC</code>,{' '}
            <code className="font-mono-tabular">QA</code> · Active Bridge:{' '}
            <strong className="font-mono-tabular">{bootstrap.bridgeMode}</strong>
          </p>
          {resetMessage && (
            <div
              className="rounded px-3 py-2 text-[11.5px]"
              style={{ backgroundColor: 'var(--sem-allow-bg)', border: '1px solid var(--sem-allow-border)', color: 'var(--sem-allow-fg)' }}
            >
              {resetMessage}
            </div>
          )}
        </div>
      </SectionCard>

      {/* Governance Role Assignments */}
      <SectionCard
        title="Governance Role Assignments (Server-Side Authorization)"
        subtitle="Roles enforced by Approval Service & Policy Studio. Never trusted from client payloads."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                <th className="py-2 pr-3 font-medium">User</th>
                <th className="py-2 pr-3 font-medium">Account ID</th>
                <th className="py-2 pr-3 font-medium">Role</th>
                <th className="py-2 pr-3 font-medium">Project Scope</th>
                <th className="py-2 text-right font-medium">Assigned By</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {roleAssignments.map((ra) => (
                <tr key={ra.id}>
                  <td className="py-2 pr-3 font-medium">{ra.displayName}</td>
                  <td className="py-2 pr-3 font-mono-tabular text-[11px]" style={{ color: 'var(--text-muted)' }}>{ra.accountId}</td>
                  <td className="py-2 pr-3"><StatusPill status={ra.role} /></td>
                  <td className="py-2 pr-3 font-mono-tabular text-[11px]">{ra.projectScope.join(', ')}</td>
                  <td className="py-2 text-right text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>{ra.assignedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Operational Diagnostics & Retention */}
      <div className="grid gap-4 md:grid-cols-2">
        <SectionCard title="Operational Diagnostics & Forge Quotas">
          <dl className="grid grid-cols-2 gap-2 text-[12px] font-mono-tabular">
            <dt style={{ color: 'var(--text-muted)' }}>Forge App ID</dt>
            <dd className="truncate">8189a387-d72a-4b40-99ab-79e594cb5ac4</dd>
            <dt style={{ color: 'var(--text-muted)' }}>Runtime</dt>
            <dd>nodejs26.x (arm64, 512MB)</dd>
            <dt style={{ color: 'var(--text-muted)' }}>Storage Model</dt>
            <dd>Forge SQL + KVS Leases</dd>
            <dt style={{ color: 'var(--text-muted)' }}>Ledger Records</dt>
            <dd>{ledgerCount}</dd>
          </dl>
        </SectionCard>

        <SectionCard title="Data Retention Policy">
          <div className="space-y-2 text-[12px]">
            <label className="block" style={{ color: 'var(--text-secondary)' }}>
              Evidence Ledger Retention (Days)
            </label>
            <input
              type="number"
              min={30}
              max={3650}
              value={retentionDays}
              onChange={(e) => setRetentionDays(Number(e.target.value))}
              className="rounded px-2.5 py-1.5 font-mono-tabular text-[12px] w-32"
              style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
            />
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Hosted Forge SQL & KVS inherit Atlassian site data residency automatically (zero external egress).
            </p>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
