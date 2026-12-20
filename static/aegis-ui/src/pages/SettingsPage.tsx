import React, { useState } from 'react';
import { RefreshCw, RotateCcw, UserPlus } from 'lucide-react';
import type { BootstrapContext, GovernanceRole, GovernanceRoleAssignment } from '@shared/types';
import { PillInput, PillSelect, PrimaryButton, SectionCard, StatusPill } from '@/components/Primitives';

export function SettingsPage({
  bootstrap,
  roleAssignments,
  ledgerCount,
  onResetDemo,
  onSyncProjects,
  onUpsertRole,
}: {
  bootstrap: BootstrapContext;
  roleAssignments: GovernanceRoleAssignment[];
  ledgerCount: number;
  onResetDemo: () => void;
  onSyncProjects?: (
    projectKeys: string[]
  ) => Promise<{ syncedNodes: number; syncedEdges: number; durationMs: number; findingsOpened: number }> | {
    syncedNodes: number;
    syncedEdges: number;
    durationMs: number;
    findingsOpened: number;
  };
  onUpsertRole?: (input: {
    accountId: string;
    displayName: string;
    role: GovernanceRole;
    projectScope: string[];
  }) => Promise<unknown> | unknown;
}) {
  const [retentionDays, setRetentionDays] = useState(365);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [syncKeys, setSyncKeys] = useState('');
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const [roleAccountId, setRoleAccountId] = useState('');
  const [roleDisplayName, setRoleDisplayName] = useState('');
  const [roleValue, setRoleValue] = useState<GovernanceRole>('SECURITY_REVIEWER');
  const [roleScope, setRoleScope] = useState('REL, SEC');
  const [roleSavedMessage, setRoleSavedMessage] = useState<string | null>(null);

  const handleSync = async () => {
    if (!onSyncProjects) return;
    setSyncing(true);
    try {
      const keys = syncKeys
        .split(',')
        .map((k) => k.trim().toUpperCase())
        .filter(Boolean);
      const res = await onSyncProjects(keys);
      setSyncStatus(
        `Synced ${res.syncedNodes} nodes & ${res.syncedEdges} edges in ${res.durationMs}ms (${res.findingsOpened} findings opened).`
      );
    } finally {
      setSyncing(false);
    }
  };

  const handleRoleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpsertRole || !roleAccountId.trim()) return;
    const scope = roleScope
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    await onUpsertRole({
      accountId: roleAccountId.trim(),
      displayName: roleDisplayName.trim() || roleAccountId.trim(),
      role: roleValue,
      projectScope: scope.length > 0 ? scope : ['*'],
    });
    setRoleSavedMessage(`Assigned ${roleValue} to ${roleDisplayName.trim() || roleAccountId.trim()}.`);
    setRoleAccountId('');
    setRoleDisplayName('');
  };

  return (
    <div className="space-y-4">
      <SectionCard
        title="MeridianPay Flagship Demo Environment"
        subtitle="Explicitly marked synthetic demonstration dataset for reproducible 15-step end-to-end verification."
        ambientTone="emerald"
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
        <div className="text-[12px] space-y-2.5" style={{ color: 'var(--text-secondary)' }}>
          <p>
            Projects: <code className="font-mono-tabular">REL</code>, <code className="font-mono-tabular">PAY</code>,{' '}
            <code className="font-mono-tabular">INFRA</code>, <code className="font-mono-tabular">SEC</code>,{' '}
            <code className="font-mono-tabular">QA</code> · Active Bridge:{' '}
            <strong className="font-mono-tabular">{bootstrap.bridgeMode}</strong>
          </p>
          {resetMessage && (
            <div
              className="rounded-2xl px-4 py-2.5 text-[11.5px]"
              style={{ backgroundColor: 'var(--sem-allow-bg)', border: '1px solid var(--sem-allow-border)', color: 'var(--sem-allow-fg)' }}
            >
              {resetMessage}
            </div>
          )}
        </div>
      </SectionCard>

      {onSyncProjects && (
        <SectionCard
          title="Live Jira Project Synchronization"
          subtitle="Triggers syncJiraProjects resolver to refresh the dependency graph from Jira Cloud."
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <PillInput
              value={syncKeys}
              onChange={(e) => setSyncKeys(e.target.value)}
              placeholder="Leave blank to auto-discover all Jira projects (or e.g. ITO, PAY)"
              className="flex-1 min-w-[200px] font-mono-tabular"
            />
            <PrimaryButton variant="primary" size="sm" disabled={syncing} onClick={handleSync}>
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Syncing...' : 'Sync Jira Projects'}
            </PrimaryButton>
          </div>
          {syncStatus && (
            <div
              className="mt-3 rounded-2xl px-4 py-2 text-[11.5px]"
              style={{ backgroundColor: 'var(--sem-allow-bg)', border: '1px solid var(--sem-allow-border)', color: 'var(--sem-allow-fg)' }}
            >
              {syncStatus}
            </div>
          )}
        </SectionCard>
      )}

      <SectionCard
        title="Governance Role Assignments (Server-Side Authorization)"
        subtitle="Roles enforced by Approval Service & Policy Studio. Never trusted from client payloads."
      >
        {onUpsertRole && (
          <form
            onSubmit={handleRoleSubmit}
            className="mb-4 rounded-[20px] p-4 grid gap-2.5 md:grid-cols-5 items-end"
            style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-subtle)' }}
          >
            <div>
              <label className="block text-[10.5px] mb-1" style={{ color: 'var(--text-muted)' }}>Account ID</label>
              <PillInput
                value={roleAccountId}
                onChange={(e) => setRoleAccountId(e.target.value)}
                placeholder="acc-sec-02"
                required
                className="w-full font-mono-tabular text-[12px]"
              />
            </div>
            <div>
              <label className="block text-[10.5px] mb-1" style={{ color: 'var(--text-muted)' }}>Display Name</label>
              <PillInput
                value={roleDisplayName}
                onChange={(e) => setRoleDisplayName(e.target.value)}
                placeholder="Jordan Lee"
                className="w-full text-[12px]"
              />
            </div>
            <div>
              <label className="block text-[10.5px] mb-1" style={{ color: 'var(--text-muted)' }}>Governance Role</label>
              <PillSelect
                value={roleValue}
                onChange={(e) => setRoleValue(e.target.value as GovernanceRole)}
                className="w-full text-[12px]"
              >
                <option value="GOVERNANCE_ADMIN">GOVERNANCE_ADMIN</option>
                <option value="SECURITY_REVIEWER">SECURITY_REVIEWER</option>
                <option value="RELEASE_APPROVER">RELEASE_APPROVER</option>
                <option value="QA_APPROVER">QA_APPROVER</option>
                <option value="AUDITOR">AUDITOR</option>
              </PillSelect>
            </div>
            <div>
              <label className="block text-[10.5px] mb-1" style={{ color: 'var(--text-muted)' }}>Project Scope</label>
              <PillInput
                value={roleScope}
                onChange={(e) => setRoleScope(e.target.value)}
                placeholder="REL, SEC"
                className="w-full font-mono-tabular text-[12px]"
              />
            </div>
            <div>
              <PrimaryButton type="submit" variant="primary" size="sm" className="w-full">
                <UserPlus className="h-3.5 w-3.5" />
                Save Role
              </PrimaryButton>
            </div>
            {roleSavedMessage && (
              <div className="md:col-span-5 text-[11px]" style={{ color: 'var(--sem-allow-fg)' }}>
                {roleSavedMessage}
              </div>
            )}
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                <th className="py-2.5 pr-3 font-medium">User</th>
                <th className="py-2.5 pr-3 font-medium">Account ID</th>
                <th className="py-2.5 pr-3 font-medium">Role</th>
                <th className="py-2.5 pr-3 font-medium">Project Scope</th>
                <th className="py-2.5 text-right font-medium">Assigned By</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {roleAssignments.map((ra) => (
                <tr key={ra.id} className="transition-colors hover:bg-white/[0.02]">
                  <td className="py-3 pr-3 font-medium">{ra.displayName}</td>
                  <td className="py-3 pr-3 font-mono-tabular text-[11px]" style={{ color: 'var(--text-muted)' }}>{ra.accountId}</td>
                  <td className="py-3 pr-3"><StatusPill status={ra.role} /></td>
                  <td className="py-3 pr-3 font-mono-tabular text-[11px]">{ra.projectScope.join(', ')}</td>
                  <td className="py-3 text-right text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>{ra.assignedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <div className="grid gap-4 md:grid-cols-2">
        <SectionCard title="Operational Diagnostics & Forge Quotas">
          <dl className="grid grid-cols-2 gap-2.5 text-[12px] font-mono-tabular">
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
          <div className="space-y-2.5 text-[12px]">
            <label className="block" style={{ color: 'var(--text-secondary)' }}>
              Evidence Ledger Retention (Days)
            </label>
            <PillInput
              type="number"
              min={30}
              max={3650}
              value={retentionDays}
              onChange={(e) => setRetentionDays(Number(e.target.value))}
              className="font-mono-tabular w-36"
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
