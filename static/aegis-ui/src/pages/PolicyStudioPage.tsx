import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Code2, FileText, Link2, Plus } from 'lucide-react';
import { AttestedSealIcon } from '@/components/Icons';
import type { Policy } from '@shared/types';
import {
  FingerprintChip,
  PillInput,
  PillSelect,
  PrimaryButton,
  SectionCard,
  SideDrawer,
  StatusPill,
} from '@/components/Primitives';

export function PolicyStudioPage({
  policies,
  onPublishPolicy,
  onCreateDraft,
  onLinkConfluence,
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
  onLinkConfluence?: (
    policyId: string,
    confluencePageId: string
  ) => Promise<{ driftDetected: boolean; pageVersion: number }> | { driftDetected: boolean; pageVersion: number };
}) {
  const [selected, setSelected] = useState<Policy | null>(null);
  const [showBuilder, setShowBuilder] = useState(false);
  const [confluenceInput, setConfluenceInput] = useState('');
  const [linking, setLinking] = useState(false);
  const [linkStatus, setLinkStatus] = useState<{ kind: 'ok' | 'drift' | 'error'; message: string } | null>(null);

  const [slug, setSlug] = useState('POL-SEC-GATE-001');
  const [name, setName] = useState('Blocking Dependency Completion Gate');
  const [description, setDescription] = useState('Require all linked blocking dependencies to be Done before transition.');
  const [enforcement, setEnforcement] = useState<Policy['enforcement']>('MANDATORY');
  const [onFailure] = useState<Policy['onFailure']>('BLOCK');
  const [onUnknown, setOnUnknown] = useState<Policy['onUnknown']>('BLOCK');
  const [projectKey, setProjectKey] = useState('');
  const [targetStatus, setTargetStatus] = useState('Done');
  const [linkedProjectKey, setLinkedProjectKey] = useState('');
  const [requireSoD, setRequireSoD] = useState(false);

  const handleSubmitDraft = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateDraft({
      slug,
      name,
      description,
      enforcement,
      onFailure: requireSoD ? 'REVIEW' : onFailure,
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
        title="Policy-as-Code Studio"
        subtitle="Deterministic Kleene 3-valued JSON AST policies. Rovo-extracted drafts remain untrusted DRAFTs until explicitly published by a Governance Admin."
        actions={
          <PrimaryButton variant="primary" size="sm" onClick={() => setShowBuilder((v) => !v)}>
            <Plus className="h-3.5 w-3.5" />
            {showBuilder ? 'Close Builder' : 'New Policy Rule'}
          </PrimaryButton>
        }
      >
        {showBuilder && (
          <form
            onSubmit={handleSubmitDraft}
            className="mb-5 rounded-[20px] p-5 space-y-3.5"
            style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-strong)' }}
          >
            <div className="text-[12.5px] font-semibold">No-Code Policy Rule Builder (Compiles to Typed Zod AST)</div>
            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <label className="block text-[11px] mb-1.5" style={{ color: 'var(--text-muted)' }}>Policy Slug</label>
                <PillInput value={slug} onChange={(e) => setSlug(e.target.value)} required className="w-full font-mono-tabular" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[11px] mb-1.5" style={{ color: 'var(--text-muted)' }}>Policy Name</label>
                <PillInput value={name} onChange={(e) => setName(e.target.value)} required className="w-full" />
              </div>
            </div>
            <div>
              <label className="block text-[11px] mb-1.5" style={{ color: 'var(--text-muted)' }}>Description</label>
              <PillInput value={description} onChange={(e) => setDescription(e.target.value)} required className="w-full" />
            </div>
            <div className="grid gap-3 md:grid-cols-5">
              <div>
                <label className="block text-[11px] mb-1.5" style={{ color: 'var(--text-muted)' }}>Target Project</label>
                <PillInput value={projectKey} onChange={(e) => setProjectKey(e.target.value.toUpperCase())} className="w-full font-mono-tabular" />
              </div>
              <div>
                <label className="block text-[11px] mb-1.5" style={{ color: 'var(--text-muted)' }}>Target Status</label>
                <PillInput value={targetStatus} onChange={(e) => setTargetStatus(e.target.value)} className="w-full font-mono-tabular" />
              </div>
              <div>
                <label className="block text-[11px] mb-1.5" style={{ color: 'var(--text-muted)' }}>Blocking Project</label>
                <PillInput
                  value={linkedProjectKey}
                  onChange={(e) => setLinkedProjectKey(e.target.value.toUpperCase())}
                  disabled={requireSoD}
                  className="w-full font-mono-tabular disabled:opacity-40"
                />
              </div>
              <div>
                <label className="block text-[11px] mb-1.5" style={{ color: 'var(--text-muted)' }}>Enforcement</label>
                <PillSelect value={enforcement} onChange={(e) => setEnforcement(e.target.value as Policy['enforcement'])} className="w-full">
                  <option value="MANDATORY">MANDATORY</option>
                  <option value="ADVISORY">ADVISORY</option>
                </PillSelect>
              </div>
              <div>
                <label className="block text-[11px] mb-1.5" style={{ color: 'var(--text-muted)' }}>On UNKNOWN</label>
                <PillSelect value={onUnknown} onChange={(e) => setOnUnknown(e.target.value as Policy['onUnknown'])} className="w-full">
                  <option value="BLOCK">BLOCK (Fail-Closed)</option>
                  <option value="REVIEW">REVIEW</option>
                </PillSelect>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <label className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[12px] cursor-pointer" style={{ backgroundColor: 'var(--bg-surface)' }}>
                <input type="checkbox" checked={requireSoD} onChange={(e) => setRequireSoD(e.target.checked)} />
                Require Independent Reviewer Separation of Duties (SoD)
              </label>
              <PrimaryButton type="submit" variant="primary" size="sm">
                Save Policy Draft
              </PrimaryButton>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                <th className="py-2.5 pr-3 font-medium">Slug</th>
                <th className="py-2.5 pr-3 font-medium">Policy</th>
                <th className="py-2.5 pr-3 font-medium">Scope</th>
                <th className="py-2.5 pr-3 font-medium">Enforcement</th>
                <th className="py-2.5 pr-3 font-medium">Confluence</th>
                <th className="py-2.5 pr-3 font-medium">Status</th>
                <th className="py-2.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {policies.map((p) => (
                <tr key={p.id} onClick={() => setSelected(p)} className="cursor-pointer transition-colors hover:bg-white/[0.02]">
                  <td className="py-3 pr-3 font-mono-tabular font-semibold whitespace-nowrap">
                    {p.slug} <span style={{ color: 'var(--text-muted)' }}>v{p.currentVersion}</span>
                  </td>
                  <td className="py-3 pr-3">
                    <div className="font-medium">{p.name}</div>
                    <div className="text-[11px] truncate max-w-sm" style={{ color: 'var(--text-muted)' }}>
                      {p.description}
                    </div>
                  </td>
                  <td className="py-3 pr-3">
                    <span className="rounded-full px-2.5 py-0.5 text-[11px] font-mono-tabular" style={{ backgroundColor: 'var(--bg-inset)', color: 'var(--text-secondary)' }}>
                      {p.scope.projectKeys.join(', ')} → {p.scope.targetStatuses.join('/')}
                    </span>
                  </td>
                  <td className="py-3 pr-3 font-mono-tabular text-[11px]">
                    {p.enforcement} · <span style={{ color: 'var(--text-muted)' }}>UNK→{p.onUnknown}</span>
                  </td>
                  <td className="py-3 pr-3 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    {p.confluencePageTitle ? (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5" style={{ backgroundColor: 'var(--bg-inset)' }}>
                          <FileText className="h-3 w-3" /> v{p.confluencePageVersion}
                        </span>
                        {p.confluenceLiveVersion !== undefined &&
                          p.confluencePageVersion !== undefined &&
                          p.confluenceLiveVersion > p.confluencePageVersion && (
                            <span
                              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                              style={{ backgroundColor: 'var(--sem-review-bg)', color: 'var(--sem-review-fg)' }}
                            >
                              <AlertTriangle className="h-2.5 w-2.5" />
                              Drift v{p.confluenceLiveVersion}
                            </span>
                          )}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>Standalone</span>
                    )}
                  </td>
                  <td className="py-3 pr-3"><StatusPill status={p.lifecycleStatus} /></td>
                  <td className="py-3 text-right" onClick={(e) => e.stopPropagation()}>
                    {p.lifecycleStatus === 'DRAFT' ? (
                      <PrimaryButton variant="primary" size="sm" onClick={() => onPublishPolicy(p.id)}>
                        <AttestedSealIcon className="h-3.5 w-3.5" />
                        Publish
                      </PrimaryButton>
                    ) : (
                      <PrimaryButton variant="secondary" size="sm" onClick={() => setSelected(p)}>
                        <Code2 className="h-3.5 w-3.5" />
                        AST
                      </PrimaryButton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <SideDrawer
        open={Boolean(selected)}
        title={selected ? `${selected.slug} (v${selected.currentVersion})` : ''}
        subtitle={selected ? `Origin: ${selected.origin} · Enforcement: ${selected.enforcement}` : undefined}
        onClose={() => {
          setSelected(null);
          setLinkStatus(null);
        }}
      >
        {selected && (() => {
          const activePolicy = policies.find((p) => p.id === selected.id) ?? selected;
          const hasDrift =
            activePolicy.confluenceLiveVersion !== undefined &&
            activePolicy.confluencePageVersion !== undefined &&
            activePolicy.confluenceLiveVersion > activePolicy.confluencePageVersion;
          return (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <StatusPill status={activePolicy.lifecycleStatus} />
                <FingerprintChip label="Policy Hash" hash={activePolicy.policyHash} />
              </div>
              <p className="text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
                {activePolicy.description}
              </p>
              {hasDrift && (
                <div
                  className="flex items-start gap-2 rounded-2xl p-3.5 text-[11.5px]"
                  style={{ backgroundColor: 'var(--sem-review-bg)', border: '1px solid var(--sem-review-border)', color: 'var(--sem-review-fg)' }}
                >
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <strong>Confluence Policy Drift Detected:</strong> Linked page{' '}
                    <code className="font-mono-tabular">{activePolicy.confluencePageId}</code> is pinned to v
                    {activePolicy.confluencePageVersion}, while live Confluence is at v{activePolicy.confluenceLiveVersion}.
                    Review the policy prose and re-publish a new AST version.
                  </div>
                </div>
              )}
              {activePolicy.origin === 'ROVO_EXTRACTED' && activePolicy.lifecycleStatus === 'DRAFT' && (
                <div
                  className="rounded-2xl p-3.5 text-[11.5px]"
                  style={{ backgroundColor: 'var(--sem-review-bg)', border: '1px solid var(--sem-review-border)', color: 'var(--sem-review-fg)' }}
                >
                  <strong>Untrusted Rovo Draft:</strong> Extracted from Confluence policy prose. Review the compiled JSON AST below before publishing.
                </div>
              )}
              {onLinkConfluence && (
                <div
                  className="rounded-2xl p-3.5 space-y-2.5"
                  style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-subtle)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                      Confluence Policy Linker
                    </span>
                    {activePolicy.confluencePageId && (
                      <span className="text-[10.5px] font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
                        Linked: {activePolicy.confluencePageId} (v{activePolicy.confluencePageVersion})
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <PillInput
                      value={confluenceInput}
                      onChange={(e) => setConfluenceInput(e.target.value)}
                      placeholder={activePolicy.confluencePageId ?? 'Numeric Confluence Page ID (e.g. 131073)'}
                      className="flex-1 min-w-[180px] font-mono-tabular text-[12px]"
                    />
                    <PrimaryButton
                      variant="secondary"
                      size="sm"
                      disabled={linking || !confluenceInput.trim()}
                      onClick={async () => {
                        const pageId = confluenceInput.trim();
                        if (!pageId) return;
                        setLinking(true);
                        setLinkStatus(null);
                        try {
                          const res = await onLinkConfluence(activePolicy.id, pageId);
                          setLinkStatus({
                            kind: res.driftDetected ? 'drift' : 'ok',
                            message: res.driftDetected
                              ? `Linked ${pageId} (v${res.pageVersion}) — live Confluence drift detected!`
                              : `Linked ${pageId} (v${res.pageVersion}) — in sync.`,
                          });
                          setConfluenceInput('');
                        } catch (err) {
                          setLinkStatus({
                            kind: 'error',
                            message: err instanceof Error ? err.message : 'Failed to link Confluence page.',
                          });
                        } finally {
                          setLinking(false);
                        }
                      }}
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      {linking ? 'Linking...' : 'Link Page'}
                    </PrimaryButton>
                  </div>
                  {linkStatus && (
                    <div
                      className="rounded-xl px-3 py-2 text-[11px]"
                      style={{
                        backgroundColor:
                          linkStatus.kind === 'error'
                            ? 'var(--sem-block-bg)'
                            : linkStatus.kind === 'drift'
                              ? 'var(--sem-review-bg)'
                              : 'var(--sem-allow-bg)',
                        color:
                          linkStatus.kind === 'error'
                            ? 'var(--sem-block-fg)'
                            : linkStatus.kind === 'drift'
                              ? 'var(--sem-review-fg)'
                              : 'var(--sem-allow-fg)',
                      }}
                    >
                      {linkStatus.message}
                    </div>
                  )}
                </div>
              )}
              <div>
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Deterministic Policy AST (Zod-Validated JSON)
                </div>
                <pre
                  className="overflow-x-auto rounded-2xl p-3.5 text-[11px] font-mono-tabular"
                  style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}
                >
                  {JSON.stringify(activePolicy.ast, null, 2)}
                </pre>
              </div>
              {activePolicy.lifecycleStatus === 'DRAFT' && (
                <PrimaryButton
                  variant="primary"
                  className="w-full"
                  onClick={() => {
                    onPublishPolicy(activePolicy.id);
                    setSelected(null);
                  }}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Approve & Publish Policy Version
                </PrimaryButton>
              )}
            </div>
          );
        })()}
      </SideDrawer>
    </div>
  );
}
