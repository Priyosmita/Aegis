import React, { useMemo, useState } from 'react';
import { Activity, Lock, Search } from 'lucide-react';
import type { GraphNode, SubgraphView } from '@shared/types';
import { GraphCanvas } from '@/components/GraphCanvas';
import { PrimaryButton, ProvenanceBadge, SectionCard, SideDrawer } from '@/components/Primitives';

export function GraphPage({
  subgraph,
  onSimulateNode,
}: {
  subgraph: SubgraphView;
  onSimulateNode: (issueKey: string) => void;
}) {
  const [projectFilter, setProjectFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);

  const projects = useMemo(
    () => ['ALL', ...Array.from(new Set(subgraph.nodes.map((n) => n.projectKey).filter(Boolean) as string[]))],
    [subgraph.nodes]
  );

  const filteredNodes = useMemo(() => {
    return subgraph.nodes.filter((n) => {
      if (projectFilter !== 'ALL' && n.projectKey !== projectFilter) return false;
      if (search && !`${n.externalKey} ${n.title}`.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [subgraph.nodes, projectFilter, search]);

  const filteredNodeIds = useMemo(() => new Set(filteredNodes.map((n) => n.id)), [filteredNodes]);
  const filteredEdges = useMemo(
    () => subgraph.edges.filter((e) => filteredNodeIds.has(e.sourceId) && filteredNodeIds.has(e.targetId)),
    [subgraph.edges, filteredNodeIds]
  );

  const impactedKeys = useMemo(
    () => subgraph.nodes.filter((n) => n.statusCategory !== 'done' && n.externalKey === 'SEC-42').map((n) => n.externalKey),
    [subgraph.nodes]
  );

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-md px-3.5 py-2.5"
        style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter key or title..."
              className="rounded pl-8 pr-3 py-1 text-[12px]"
              style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}
            />
          </div>
          <div className="flex items-center gap-1">
            {projects.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setProjectFilter(p)}
                className="rounded px-2 py-1 text-[11px] font-mono-tabular cursor-pointer"
                style={{
                  backgroundColor: projectFilter === p ? 'var(--text-primary)' : 'var(--bg-surface)',
                  color: projectFilter === p ? 'var(--bg-canvas)' : 'var(--text-secondary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 text-[11.5px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
          <span>Nodes: {filteredNodes.length}</span>
          <span>Edges: {filteredEdges.length}</span>
          {subgraph.redactedCount > 0 && (
            <span className="inline-flex items-center gap-1" style={{ color: 'var(--sem-unknown-fg)' }}>
              <Lock className="h-3 w-3" /> {subgraph.redactedCount} redacted (permission-scoped)
            </span>
          )}
        </div>
      </div>

      {/* Interactive Graph Canvas */}
      <GraphCanvas
        nodes={filteredNodes}
        edges={filteredEdges}
        impactedKeys={impactedKeys}
        onSelectNode={(n) => setSelectedNode(n)}
        height={520}
      />

      {/* Node Inspector Drawer */}
      <SideDrawer
        open={Boolean(selectedNode)}
        title={selectedNode ? `${selectedNode.externalKey} — ${selectedNode.nodeType}` : ''}
        subtitle={selectedNode?.projectKey ? `Project ${selectedNode.projectKey}` : undefined}
        onClose={() => setSelectedNode(null)}
      >
        {selectedNode && (
          <div className="space-y-4">
            <div>
              <p className="text-[13.5px] font-semibold">{selectedNode.title}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <ProvenanceBadge status={selectedNode.provenance.status} source={selectedNode.provenance.source} />
                <span
                  className="rounded px-2 py-0.5 text-[11px] font-mono-tabular"
                  style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
                >
                  Status: {selectedNode.statusName ?? 'Unknown'}
                </span>
              </div>
            </div>

            {selectedNode.provenance.status === 'RESTRICTED' ? (
              <div
                className="rounded p-3 text-[12px]"
                style={{ backgroundColor: 'var(--sem-unknown-bg)', border: '1px solid var(--sem-unknown-border)' }}
              >
                <strong>Permission-Aware Redaction Active (ADR-008):</strong> You do not have Jira read permission for this linked issue.
                Metadata is hidden and policies treat it as Kleene <code className="font-mono-tabular">UNKNOWN</code> (fail-closed).
              </div>
            ) : (
              <>
                <SectionCard title="Provenance & Metadata">
                  <dl className="grid grid-cols-2 gap-2 text-[11.5px]">
                    <dt style={{ color: 'var(--text-muted)' }}>Assignee</dt>
                    <dd>{selectedNode.assigneeDisplayName ?? 'Unassigned'}</dd>
                    <dt style={{ color: 'var(--text-muted)' }}>Issue Type</dt>
                    <dd>{selectedNode.issueType ?? '—'}</dd>
                    <dt style={{ color: 'var(--text-muted)' }}>Source</dt>
                    <dd className="font-mono-tabular">{selectedNode.provenance.source}</dd>
                    <dt style={{ color: 'var(--text-muted)' }}>Version</dt>
                    <dd className="font-mono-tabular">{selectedNode.provenance.sourceVersion ?? '—'}</dd>
                  </dl>
                </SectionCard>

                <PrimaryButton
                  variant="primary"
                  className="w-full"
                  onClick={() => {
                    onSimulateNode(selectedNode.externalKey);
                    setSelectedNode(null);
                  }}
                >
                  <Activity className="h-3.5 w-3.5" />
                  Open in Butterfly Simulation Lab
                </PrimaryButton>
              </>
            )}
          </div>
        )}
      </SideDrawer>
    </div>
  );
}
