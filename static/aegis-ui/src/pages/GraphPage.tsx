import React, { useMemo, useState } from 'react';
import { Activity, Lock, Plus, Search } from 'lucide-react';
import type { GraphNode, SubgraphView } from '@shared/types';
import { GraphCanvas } from '@/components/GraphCanvas';
import {
  PillInput,
  PrimaryButton,
  ProvenanceBadge,
  SectionCard,
  SegmentedPills,
  SideDrawer,
} from '@/components/Primitives';

export function GraphPage({
  subgraph,
  projectFilter = 'ALL',
  searchQuery = '',
  onChangeFilter,
  onChangeSearch,
  onSimulateNodeInNewTab,
}: {
  subgraph: SubgraphView;
  projectFilter?: string;
  searchQuery?: string;
  onChangeFilter: (project: string) => void;
  onChangeSearch: (q: string) => void;
  onSimulateNodeInNewTab: (issueKey: string) => void;
}) {
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);

  const projects = useMemo(
    () => ['ALL', ...Array.from(new Set(subgraph.nodes.map((n) => n.projectKey).filter(Boolean) as string[]))],
    [subgraph.nodes]
  );

  const filteredNodes = useMemo(() => {
    return subgraph.nodes.filter((n) => {
      if (projectFilter !== 'ALL' && n.projectKey !== projectFilter) return false;
      if (searchQuery && !`${n.externalKey} ${n.title}`.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [subgraph.nodes, projectFilter, searchQuery]);

  const filteredNodeIds = useMemo(() => new Set(filteredNodes.map((n) => n.id)), [filteredNodes]);
  const filteredEdges = useMemo(
    () => subgraph.edges.filter((e) => filteredNodeIds.has(e.sourceId) && filteredNodeIds.has(e.targetId)),
    [subgraph.edges, filteredNodeIds]
  );

  const impactedKeys = useMemo(() => {
    const blockingSources = new Set(subgraph.edges.filter((e) => e.edgeType === 'BLOCKS').map((e) => e.sourceId));
    return subgraph.nodes
      .filter((n) => n.statusCategory !== 'done' && blockingSources.has(n.id))
      .map((n) => n.externalKey);
  }, [subgraph.nodes, subgraph.edges]);

  const rootKey = subgraph.nodes.find((n) => n.id === subgraph.rootId)?.externalKey ?? subgraph.nodes[0]?.externalKey;

  return (
    <div className="space-y-4">
      <div className="bento-card flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 px-4 py-3">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 min-w-0">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />
            <PillInput
              type="text"
              value={searchQuery}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder="Search nodes or commitments..."
              className="pl-9 w-full rounded-full"
            />
          </div>

          <SegmentedPills
            layoutGroupId="graph-project-filter"
            value={projectFilter}
            onChange={onChangeFilter}
            options={projects.map((p) => ({ value: p, label: p }))}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 text-[11.5px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
          {subgraph.redactedCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1" style={{ backgroundColor: 'var(--bg-inset)', color: 'var(--sem-unknown-fg)' }}>
              <Lock className="h-3 w-3" /> {subgraph.redactedCount} redacted
            </span>
          )}
          {rootKey && (
            <PrimaryButton variant="secondary" size="sm" onClick={() => onSimulateNodeInNewTab(rootKey)}>
              <Plus className="h-3.5 w-3.5" />
              New Butterfly Tab
            </PrimaryButton>
          )}
        </div>
      </div>

      <GraphCanvas
        nodes={filteredNodes}
        edges={filteredEdges}
        impactedKeys={impactedKeys}
        highlightedKeys={rootKey ? [rootKey] : []}
        onSelectNode={(n) => setSelectedNode(n)}
        onQuickSimulate={(key) => onSimulateNodeInNewTab(key)}
        height={560}
      />

      <SideDrawer
        open={Boolean(selectedNode)}
        title={selectedNode ? `${selectedNode.externalKey} · ${selectedNode.nodeType}` : ''}
        subtitle={selectedNode?.projectKey ? `Project ${selectedNode.projectKey}` : undefined}
        onClose={() => setSelectedNode(null)}
      >
        {selectedNode && (
          <div className="space-y-4">
            <div>
              <p className="text-[14px] font-semibold">{selectedNode.title}</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <ProvenanceBadge status={selectedNode.provenance.status} source={selectedNode.provenance.source} />
                <span
                  className="rounded-full px-3 py-0.5 text-[11px] font-mono-tabular"
                  style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-subtle)' }}
                >
                  {selectedNode.statusName ?? 'Unknown'}
                </span>
              </div>
            </div>

            {selectedNode.provenance.status === 'RESTRICTED' ? (
              <div
                className="rounded-2xl p-4 text-[12px]"
                style={{ backgroundColor: 'var(--sem-unknown-bg)', border: '1px solid var(--sem-unknown-border)' }}
              >
                <strong>Permission-Aware Redaction Active (ADR-008):</strong> Caller lacks Jira read permission for this linked issue.
                Metadata is hidden and mandatory policies evaluate it as Kleene <code className="font-mono-tabular">UNKNOWN</code> (fail-closed).
              </div>
            ) : (
              <>
                <SectionCard title="Verified Provenance">
                  <dl className="grid grid-cols-2 gap-2.5 text-[12px]">
                    <dt style={{ color: 'var(--text-muted)' }}>Owner</dt>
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
                    onSimulateNodeInNewTab(selectedNode.externalKey);
                    setSelectedNode(null);
                  }}
                >
                  <Activity className="h-3.5 w-3.5" />
                  Open {selectedNode.externalKey} in New Butterfly Tab
                </PrimaryButton>
              </>
            )}
          </div>
        )}
      </SideDrawer>
    </div>
  );
}
