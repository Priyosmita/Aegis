import React, { useMemo } from 'react';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import { Lock } from 'lucide-react';
import type { GraphEdge, GraphNode } from '@shared/types';

interface AegisFlowNodeData extends Record<string, unknown> {
  node: GraphNode;
  highlighted: boolean;
  impacted: boolean;
  selected: boolean;
}

function AegisGraphNodeCard({ data }: NodeProps<Node<AegisFlowNodeData>>) {
  const { node, highlighted, impacted } = data;
  const isRestricted = node.provenance.status === 'RESTRICTED';
  const statusColor = isRestricted
    ? 'var(--sem-unknown-fg)'
    : node.statusCategory === 'done'
      ? 'var(--sem-allow-fg)'
      : node.statusCategory === 'indeterminate'
        ? 'var(--sem-review-fg)'
        : 'var(--sem-block-fg)';

  const borderColor = impacted
    ? 'var(--sem-block-fg)'
    : highlighted
      ? 'var(--accent)'
      : 'var(--border-strong)';

  return (
    <div
      className="rounded-md px-3 py-2 shadow-sm transition-colors"
      style={{
        width: 210,
        backgroundColor: impacted ? 'var(--sem-block-bg)' : 'var(--bg-elevated)',
        border: `1.5px solid ${borderColor}`,
        color: 'var(--text-primary)',
      }}
    >
      <Handle type="target" position={Position.Left} style={{ background: borderColor, width: 7, height: 7 }} />
      <div className="flex items-center justify-between gap-1.5">
        <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[11.5px] font-semibold">
          {isRestricted ? (
            <Lock className="h-3 w-3" style={{ color: 'var(--sem-unknown-fg)' }} />
          ) : (
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: statusColor }} />
          )}
          {node.externalKey}
        </span>
        {node.projectKey && (
          <span
            className="rounded px-1.5 py-0.2 text-[9.5px] font-mono-tabular"
            style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-muted)', border: '1px solid var(--border-subtle)' }}
          >
            {node.projectKey}
          </span>
        )}
      </div>
      <p className="mt-1 truncate text-[11.5px] font-medium" title={node.title}>
        {node.title}
      </p>
      <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
        <span>{node.statusName ?? 'Unknown'}</span>
        <span>{node.provenance.status}</span>
      </div>
      <Handle type="source" position={Position.Right} style={{ background: borderColor, width: 7, height: 7 }} />
    </div>
  );
}

const nodeTypes = { aegisNode: AegisGraphNodeCard };

const PROJECT_POSITIONS: Record<string, { x: number; y: number }> = {
  'SEC-42': { x: 40, y: 50 },
  'QA-18': { x: 40, y: 185 },
  'INFRA-09': { x: 40, y: 315 },
  'PAY-204': { x: 330, y: 185 },
  'REL-101': { x: 630, y: 115 },
  RESTRICTED: { x: 40, y: 440 },
  'INC-77': { x: 330, y: 440 },
};

export function GraphCanvas({
  nodes,
  edges,
  impactedKeys = [],
  highlightedKeys = [],
  onSelectNode,
  height = 460,
}: {
  nodes: GraphNode[];
  edges: GraphEdge[];
  impactedKeys?: string[];
  highlightedKeys?: string[];
  onSelectNode?: (node: GraphNode) => void;
  height?: number;
}) {
  const flowNodes: Node<AegisFlowNodeData>[] = useMemo(() => {
    return nodes.map((n, idx) => {
      const preset = PROJECT_POSITIONS[n.externalKey] ?? {
        x: 60 + (idx % 3) * 280,
        y: 60 + Math.floor(idx / 3) * 140,
      };
      return {
        id: n.id,
        type: 'aegisNode',
        position: preset,
        data: {
          node: n,
          impacted: impactedKeys.includes(n.externalKey),
          highlighted: highlightedKeys.includes(n.externalKey),
          selected: false,
        },
      };
    });
  }, [nodes, impactedKeys, highlightedKeys]);

  const flowEdges: Edge[] = useMemo(() => {
    const idToKey = new Map(nodes.map((n) => [n.id, n.externalKey]));
    return edges.map((e) => {
      const sKey = idToKey.get(e.sourceId) ?? '';
      const tKey = idToKey.get(e.targetId) ?? '';
      const isImpactEdge = impactedKeys.includes(sKey) || impactedKeys.includes(tKey);
      const color = isImpactEdge
        ? '#f87171'
        : e.edgeType === 'BLOCKS'
          ? '#fbbf24'
          : '#60a5fa';
      return {
        id: e.id,
        source: e.sourceId,
        target: e.targetId,
        label: e.edgeType,
        animated: isImpactEdge,
        style: { stroke: color, strokeWidth: isImpactEdge ? 2 : 1.3 },
        labelStyle: { fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'monospace' },
        labelBgStyle: { fill: 'var(--bg-canvas)', fillOpacity: 0.9 },
        markerEnd: { type: MarkerType.ArrowClosed, color },
      };
    });
  }, [nodes, edges, impactedKeys]);

  return (
    <div
      className="w-full overflow-hidden rounded-md"
      style={{ height, border: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
    >
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        onNodeClick={(_, flowNode) => {
          if (onSelectNode && flowNode.data?.node) {
            onSelectNode(flowNode.data.node as GraphNode);
          }
        }}
      >
        <Background gap={20} size={1} color="var(--border-subtle)" />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
