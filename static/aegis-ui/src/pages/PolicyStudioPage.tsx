import React, { useState } from 'react';
import { CheckCircle2, Code2, FileText, Plus, ShieldCheck } from 'lucide-react';
import type { Policy } from '@shared/types';
import {
  FingerprintChip,
  PrimaryButton,
  SectionCard,
  SideDrawer,
  StatusPill,
} from '@/components/Primitives';

export function PolicyStudioPage({
  policies,
  onPublishPolicy,
  onCreateDraft,
}: {
  policies: Policy[];
  onPublishPolicy: (policyId: string) => void;
  onCreateDraft: (input: {
    slug: string;
    name: string;
    description: string;
    enforcement: Policy['enforcement'];
    onFailure: Policy['onFailure'];
    onUnknown: Policy['onUnknown'];
    projectKey: string;
    targetStatus: string;
    linkedProjectKey: string;
    requireSoD: boolean;
  }) => void;
}) {
  const [selected, setSelected] = useState<Policy | null>(null);
  const [showBuilder, setShowBuilder] = useState(false);
  const [viewAst, setViewAst] = useState(false);

  // No-code builder state
  const [slug, setSlug] = useState('POL-CUSTOM-001');
  const [name, setName] = useState('Payment Infrastructure Freeze Gate');
  const [description, setDescription] = useState('Require all linked INFRA tasks to be Done before production release.');
  const [enforcement, setEnforcement] = useState<Policy['enforcement']>('MANDATORY');
  const [onFailure, setOnFailure] = useState<Policy['onFailure']>('BLOCK');
  const [onUnknown, setOnUnknown] = useState<Policy['onUnknown']>('BLOCK');
  const [projectKey, setProjectKey] = useState('REL');
  const [targetStatus, setTargetStatus] = useState('Approved');
  const [linkedProjectKey, setLinkedProjectKey] = useState('INFRA');
  const [requireSoD, setRequireSoD] = useState(false);

  const handleSubmitDraft = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateDraft({
      slug,
      name,
      description,
      enforcement,
      onFailure,
      onUnknown,
      projectKey,
      targetStatus,
      linkedProjectKey,
      requireSoD,
    });
    setShowBuilder(false);
  };

  return (
    <div className="space-y-4">
      <SectionCard
        title="Policy-as-Code Registry"
        subtitle="Deterministic Kleene 3-valued JSON AST policies. Rovo-extracted drafts remain untrusted DRAFTs until explicitly published by a Governance Admin."
        actions={
          <PrimaryButton variant="primary" size="sm" onClick={() => setShowBuilder((v) => !v)}>
            <Plus className="h-3.5 w-3.5" />
            {showBuilder ? 'Close Builder' : 'New Policy (No-Code Builder)'}
          </PrimaryButton>
        }
      >
        {showBuilder && (
          <form
            onSubmit={handleSubmitDraft}
            className="mb-4 rounded-md p-4 space-y-3"
            style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-strong)' }}
          >
            <div className="text-[12px] font-semibold">No-Code Policy Rule Builder (Compiles to Typed Zod AST)</div>
            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <label className="block text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>Policy Slug</label>
                <input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  required
                  className="w-full rounded px-2.5 py-1.5 text-[12px] font-mono-tabular"
                  style={{ backgroundColor: 'var(--bg-canvas)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>Policy Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full rounded px-2.5 py-1.5 text-[12px]"
                  style={{ backgroundColor: 'var(--bg-canvas)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>Description</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                className="w-full rounded px-2.5 py-1.5 text-[12px]"
                style={{ backgroundColor: 'var(--bg-canvas)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}
              />
            </div>
            <div className="grid gap-3 md:grid-cols-5">
              <div>
                <label className="block text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>Target Project</label>
                <input
                  value={projectKey}
                  onChange={(e) => setProjectKey(e.target.value.toUpperCase())}
                  className="w-full rounded px-2.5 py-1.5 text-[12px] font-mono-tabular"
                  style={{ backgroundColor: 'var(--bg-canvas)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}
                />
              </div>
              <div>
                <label className="block text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>Target Status</label>
                <input
                  value={targetStatus}
                  onChange={(e) => setTargetStatus(e.target.value)}
                  className="w-full rounded px-2.5 py-1.5 text-[12px] font-mono-tabular"
                  style={{ backgroundColor: 'var(--bg-canvas)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}
                />
              </div>
              <div>
                <label className="block text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>Blocking Project</label>
                <input
                  value={linkedProjectKey}
                  onChange={(e) => setLinkedProjectKey(e.target.value.toUpperCase())}
                  disabled={requireSoD}
                  className="w-full rounded px-2.5 py-1.5 text-[12px] font-mono-tabular disabled:opacity-40"
                  style={{ backgroundColor: 'var(--bg-canvas)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}
                />
              </div>
              <div>
                <label className="block text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>Enforcement</label>
                <select
                  value={enforcement}
                  onChange={(e) => setEnforcement(e.target.value as Policy['enforcement'])}
                  className="w-full rounded px-2 py-1.5 text-[12px]"
                  style={{ backgroundColor: 'var(--bg-canvas)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}
                >
                  <option value="MANDATORY">MANDATORY</option>
                  <option value="ADVISORY">ADVISORY</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>On UNKNOWN (Fail-Closed)</label>
                <select
                  value={onUnknown}
                  onChange={(e) => setOnUnknown(e.target.value as Policy['onUnknown'])}
                  className="w-full rounded px-2 py-1.5 text-[12px]"
                  style={{ backgroundColor: 'var(--bg-canvas)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}
                >
                  <option value="BLOCK">BLOCK (Default)</option>
                  <option value="REVIEW">REVIEW</option>
                </select>
              </div>
            </div>
            <div className="flex items-center justify-between pt-2">
              <label className="inline-flex items-center gap-2 text-[12px] cursor-pointer">
                <input type="checkbox" checked={requireSoD} onChange={(e) => setRequireSoD(e.target.checked)} />
                Require Independent Reviewer Separation of Duties (SoD)
              </label>
              <PrimaryButton type="submit" variant="primary" size="sm">
                Save Policy Draft
              </PrimaryButton>
            </div>
          </form>
        )}

        {/* Policy Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                <th className="py-2 pr-3 font-medium">Slug / Version</th>
                <th className="py-2 pr-3 font-medium">Policy</th>
                <th className="py-2 pr-3 font-medium">Scope</th>
                <th className="py-2 pr-3 font-medium">Enforcement</th>
                <th className="py-2 pr-3 font-medium">Confluence Source</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {policies.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => setSelected(p)}
                  className="cursor-pointer transition-colors hover:opacity-90"
                >
                  <td className="py-2.5 pr-3 font-mono-tabular font-semibold whitespace-nowrap">
                    {p.slug} <span style={{ color: 'var(--text-muted)' }}>v{p.currentVersion}</span>
                  </td>
                  <td className="py-2.5 pr-3">
                    <div className="font-medium">{p.name}</div>
                    <div className="text-[11px] truncate max-w-sm" style={{ color: 'var(--text-muted)' }}>
                      {p.description}
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 font-mono-tabular text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    {p.scope.projectKeys.join(', ')} → {p.scope.targetStatuses.join('/')}
                  </td>
                  <td className="py-2.5 pr-3 font-mono-tabular text-[11px]">
                    {p.enforcement} · <span style={{ color: 'var(--text-muted)' }}>UNK→{p.onUnknown}</span>
                  </td>
                  <td className="py-2.5 pr-3 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    {p.confluencePageTitle ? (
                      <span className="inline-flex items-center gap-1">
                        <FileText className="h-3 w-3" /> v{p.confluencePageVersion}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>Standalone</span>
                    )}
                  </td>
                  <td className="py-2.5 pr-3">
                    <StatusPill status={p.lifecycleStatus} />
                  </td>
                  <td className="py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                    {p.lifecycleStatus === 'DRAFT' ? (
                      <PrimaryButton variant="primary" size="sm" onClick={() => onPublishPolicy(p.id)}>
                        <ShieldCheck className="h-3 w-3" />
                        Publish
                      </PrimaryButton>
                    ) : (
                      <PrimaryButton variant="ghost" size="sm" onClick={() => setSelected(p)}>
                        <Code2 className="h-3.5 w-3.5" />
                        Inspect
                      </PrimaryButton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Policy Detail & AST Drawer */}
      <SideDrawer
        open={Boolean(selected)}
        title={selected ? `${selected.slug} (v${selected.currentVersion})` : ''}
        subtitle={selected ? `Origin: ${selected.origin} · Enforcement: ${selected.enforcement}` : undefined}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <StatusPill status={selected.lifecycleStatus} />
              <FingerprintChip label="Policy Hash" hash={selected.policyHash} />
            </div>
            <p className="text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
              {selected.description}
            </p>
            {selected.origin === 'ROVO_EXTRACTED' && selected.lifecycleStatus === 'DRAFT' && (
              <div
                className="rounded p-3 text-[11.5px]"
                style={{ backgroundColor: 'var(--sem-review-bg)', border: '1px solid var(--sem-review-border)', color: 'var(--sem-review-fg)' }}
              >
                <strong>Untrusted Rovo Draft:</strong> Extracted from Confluence policy prose. Review the compiled JSON AST below before publishing.
              </div>
            )}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Deterministic Policy AST (Zod-Validated JSON)
                </span>
                <button
                  type="button"
                  onClick={() => setViewAst((v) => !v)}
                  className="text-[11px] font-mono-tabular cursor-pointer"
                  style={{ color: 'var(--accent)' }}
                >
                  {viewAst ? 'Compact' : 'Expanded'}
                </button>
              </div>
              <pre
                className="overflow-x-auto rounded p-3 text-[11px] font-mono-tabular"
                style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}
              >
                {JSON.stringify(selected.ast, null, viewAst ? 2 : 2)}
              </pre>
            </div>
            {selected.lifecycleStatus === 'DRAFT' && (
              <PrimaryButton
                variant="primary"
                className="w-full"
                onClick={() => {
                  onPublishPolicy(selected.id);
                  setSelected(null);
                }}
              >
                <CheckCircle2 className="h-4 w-4" />
                Approve & Publish Policy Version
              </PrimaryButton>
            )}
          </div>
        )}
      </SideDrawer>
    </div>
  );
}
