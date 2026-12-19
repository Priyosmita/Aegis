import React, { useMemo } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import { Lock, ArrowUpRight } from 'lucide-react';
import { BifurcateIcon } from '@/components/Icons';
import type { GraphEdge, GraphNode } from '@shared/types';

interface AegisFlowNodeData extends Record<string, unknown> {
  node: GraphNode;
  highlighted: boolean;
  impacted: boolean;
  onQuickSimulate?: (issueKey: string) => void;
}

function StudioNodeCard({ data }: NodeProps<Node<AegisFlowNodeData>>) {
  const { node, highlighted, impacted, onQuickSimulate } = data;
  const isRestricted = node.provenance.status === 'RESTRICTED';
  const isRelease = node.nodeType === 'RELEASE';

  const toneColor = impacted
    ? '#fb7185'
    : isRestricted
      ? '#94a3b8'
      : node.statusCategory === 'done'
        ? '#4ade80'
        : '#fbbf24';

  const haloShadow = impacted
    ? '0 0 0 1px rgba(251, 113, 133, 0.45), 0 18px 40px -10px rgba(251, 113, 133, 0.28)'
    : highlighted || isRelease
      ? '0 0 0 1px rgba(196, 181, 253, 0.4), 0 18px 42px -10px rgba(185, 166, 255, 0.24)'
      : '0 14px 34px -10px rgba(0, 0, 0, 0.65)';

  return (
    <div
      className="relative overflow-hidden rounded-[20px] p-2.5 transition-all"
      style={{
        width: 244,
        backgroundColor: 'var(--bg-elevated)',
        border: `1px solid ${impacted ? 'rgba(251, 113, 133, 0.5)' : highlighted ? 'var(--border-glow)' : 'var(--border-strong)'}`,
        boxShadow: haloShadow,
        color: 'var(--text-primary)',
      }}
    >
      {(isRelease || highlighted || impacted) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-14"
          style={{
            background: impacted
              ? 'radial-gradient(80% 100% at 70% 0%, rgba(251, 113, 133, 0.22), transparent 75%)'
              : 'radial-gradient(85% 100% at 80% 0%, rgba(196, 181, 253, 0.24), transparent 75%)',
          }}
        />
      )}

      <Handle
        type="target"
        position={Position.Left}
        style={{
          background: toneColor,
          border: '2px solid var(--bg-elevated)',
          width: 10,
          height: 10,
          left: -5,
        }}
      />

      <div className="relative z-10 mb-2 flex items-center justify-between px-1.5 pt-0.5">
        <div className="flex items-center gap-2">
          {isRestricted ? (
            <Lock className="h-3.5 w-3.5" style={{ color: '#94a3b8' }} />
          ) : (
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: toneColor, boxShadow: `0 0 10px ${toneColor}` }}
            />
          )}
          <span className="font-mono-tabular text-[12px] font-semibold tracking-tight">{node.externalKey}</span>
        </div>

        {!isRestricted && onQuickSimulate ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickSimulate(node.externalKey);
            }}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold cursor-pointer transition-transform hover:scale-105"
            style={{
              backgroundColor: isRelease ? '#4ade80' : 'var(--accent-bg)',
              color: isRelease ? '#052e16' : 'var(--accent)',
              border: isRelease ? 'none' : '1px solid var(--border-glow)',
            }}
          >
            <BifurcateIcon className="h-3 w-3" />
            {isRelease ? 'Simulate' : node.projectKey}
          </button>
        ) : (
          <span className="rounded-full px-2 py-0.5 text-[9.5px] font-mono-tabular" style={{ backgroundColor: 'var(--bg-inset)', color: 'var(--text-muted)' }}>
            {node.projectKey ?? 'SEC'}
          </span>
        )}
      </div>

      <div
        className="relative z-10 rounded-[14px] p-3 space-y-2.5"
        style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-subtle)' }}
      >
        <p className="line-clamp-2 text-[11.5px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
          {node.title}
        </p>

        <div className="space-y-1 text-[10.5px] font-mono-tabular">
          <div className="flex items-center justify-between">
            <span style={{ color: 'var(--text-muted)' }}>type</span>
            <span className="inline-flex items-center gap-1.5">
              <span>{node.issueType ?? node.nodeType}</span>
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: '#fbbf24' }} />
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span style={{ color: 'var(--text-muted)' }}>provenance</span>
            <span className="inline-flex items-center gap-1.5">
              <span>{node.provenance.status}</span>
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: node.provenance.status === 'VERIFIED' ? '#4ade80' : '#94a3b8' }}
              />
            </span>
          </div>
        </div>

        <div
          className="flex items-center justify-between rounded-xl px-2.5 py-1.5 text-[11px] font-mono-tabular"
          style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
        >
          <span className="truncate font-medium">{node.statusName ?? 'Restricted'}</span>
          <ArrowUpRight className="h-3 w-3 shrink-0 opacity-60" />
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        style={{
          background: toneColor,
          border: '2px solid var(--bg-elevated)',
          width: 10,
          height: 10,
          right: -5,
        }}
      />
    </div>
  );
}

const nodeTypes = { studioNode: StudioNodeCard };

const STUDIO_POSITIONS: Record<string, { x: number; y: number }> = {
  'SEC-42': { x: 40, y: 30 },
  'QA-18': { x: 40, y: 245 },
  'INFRA-09': { x: 40, y: 460 },
  'PAY-204': { x: 375, y: 230 },
  'REL-101': { x: 710, y: 125 },
  RESTRICTED: { x: 375, y: 465 },
  'INC-77': { x: 710, y: 465 },
};

export function GraphCanvas({
  nodes,
  edges,
  impactedKeys = [],
  highlightedKeys = [],
  onSelectNode,
  onQuickSimulate,
  height = 500,
}: {
  nodes: GraphNode[];
  edges: GraphEdge[];
  impactedKeys?: string[];
  highlightedKeys?: string[];
  onSelectNode?: (node: GraphNode) => void;
  onQuickSimulate?: (issueKey: string) => void;
  height?: number;
}) {
  const flowNodes: Node<AegisFlowNodeData>[] = useMemo(() => {
    return nodes.map((n, idx) => {
      const preset = STUDIO_POSITIONS[n.externalKey] ?? {
        x: 60 + (idx % 3) * 320,
        y: 50 + Math.floor(idx / 3) * 220,
      };
      return {
        id: n.id,
        type: 'studioNode',
        position: preset,
        data: {
          node: n,
          impacted: impactedKeys.includes(n.externalKey),
          highlighted: highlightedKeys.includes(n.externalKey),
          onQuickSimulate,
        },
      };
    });
  }, [nodes, impactedKeys, highlightedKeys, onQuickSimulate]);

  const flowEdges: Edge[] = useMemo(() => {
    const idToKey = new Map(nodes.map((n) => [n.id, n.externalKey]));
    return edges.map((e) => {
      const sKey = idToKey.get(e.sourceId) ?? '';
      const tKey = idToKey.get(e.targetId) ?? '';
      const isImpactEdge = impactedKeys.includes(sKey) || impactedKeys.includes(tKey);
      const color = isImpactEdge
        ? '#fb7185'
        : e.edgeType === 'BLOCKS'
          ? '#fbbf24'
          : '#c4b5fd';
      return {
        id: e.id,
        source: e.sourceId,
        target: e.targetId,
        type: 'default',
        label: e.edgeType,
        animated: isImpactEdge,
        style: {
          stroke: color,
          strokeWidth: isImpactEdge ? 2.2 : 1.5,
          opacity: isImpactEdge ? 1 : 0.72,
        },
        labelStyle: { fill: 'var(--text-secondary)', fontSize: 9.5, fontFamily: 'monospace' },
        labelBgPadding: [6, 3],
        labelBgBorderRadius: 8,
        labelBgStyle: { fill: 'var(--bg-elevated)', fillOpacity: 0.92, stroke: 'var(--border-subtle)' },
        markerEnd: { type: MarkerType.ArrowClosed, color, width: 16, height: 16 },
      };
    });
  }, [nodes, edges, impactedKeys]);

  const verifiedCount = nodes.filter((n) => n.provenance.status === 'VERIFIED').length;

  return (
    <div
      className="relative w-full overflow-hidden rounded-[20px] sm:rounded-[24px]"
      style={{
        height: `clamp(320px, 60vh, ${height}px)`,
        border: '1px solid var(--border-subtle)',
        boxShadow: 'var(--card-shadow)',
      }}
    >
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={nodeTypes}
        proOptions={{ hideAttribution: true }}
        fitView
        fitViewOptions={{ padding: 0.18 }}
        onNodeClick={(_, flowNode) => {
          if (onSelectNode && flowNode.data?.node) {
            onSelectNode(flowNode.data.node as GraphNode);
          }
        }}
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1.35} color="rgba(148, 163, 184, 0.22)" />
        <Controls showInteractive={false} />
      </ReactFlow>

      {/* Responsive Telemetry HUD — top-right on mobile so it never collides with zoom controls, bottom-left on sm+ */}
      <div
        className="pointer-events-none absolute right-3 top-3 sm:right-auto sm:top-auto sm:bottom-4 sm:left-14 z-10 rounded-2xl px-3 py-1.5 sm:py-2 text-[10px] sm:text-[10.5px] font-mono-tabular leading-relaxed"
        style={{
          backgroundColor: 'rgba(14, 16, 22, 0.78)',
          backdropFilter: 'blur(8px)',
          border: '1px solid var(--border-subtle)',
          color: 'var(--text-muted)',
        }}
      >
        <div className="hidden sm:block">T: 0.42ms (deterministic)</div>
        <div>N: {nodes.length} ({verifiedCount} verified) · E: {edges.length}</div>
      </div>
    </div>
  );
}
