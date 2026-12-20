// Pure Organizational Graph Engine (bounded BFS/DFS, reverse-dependency lookup, 3-color cycle detection).
// Zero @forge/* imports; strictly deterministic.

import type { EdgeType, GraphEdge, GraphNode, SubgraphView } from '../../shared/types';

export interface TraversalOptions {
  direction?: 'OUTGOING' | 'INCOMING' | 'BOTH';
  maxDepth?: number;
  maxNodes?: number;
  edgeTypes?: EdgeType[];
}

const DEFAULT_MAX_DEPTH = 4;
const HARD_MAX_DEPTH = 6;
const DEFAULT_MAX_NODES = 250;

export function buildAdjacency(
  edges: GraphEdge[],
  edgeTypes?: EdgeType[]
): {
  outgoing: Map<string, GraphEdge[]>;
  incoming: Map<string, GraphEdge[]>;
} {
  const allowed = edgeTypes ? new Set(edgeTypes) : null;
  const outgoing = new Map<string, GraphEdge[]>();
  const incoming = new Map<string, GraphEdge[]>();

  for (const edge of edges) {
    if (allowed && !allowed.has(edge.edgeType)) continue;
    const outList = outgoing.get(edge.sourceId);
    if (outList) outList.push(edge);
    else outgoing.set(edge.sourceId, [edge]);

    const inList = incoming.get(edge.targetId);
    if (inList) inList.push(edge);
    else incoming.set(edge.targetId, [edge]);
  }
  return { outgoing, incoming };
}

export function detectCycles(nodes: GraphNode[], edges: GraphEdge[]): string[][] {
  const idToKey = new Map(nodes.map((n) => [n.id, n.externalKey]));
  const { outgoing } = buildAdjacency(edges);
  // 0 = unvisited, 1 = visiting (on stack), 2 = done
  const color = new Map<string, 0 | 1 | 2>();
  const stack: string[] = [];
  const cycles: string[][] = [];

  function dfs(nodeId: string) {
    color.set(nodeId, 1);
    stack.push(nodeId);
    for (const edge of outgoing.get(nodeId) ?? []) {
      const next = edge.targetId;
      const state = color.get(next) ?? 0;
      if (state === 1) {
        const idx = stack.indexOf(next);
        if (idx >= 0) {
          cycles.push([...stack.slice(idx), next].map((id) => idToKey.get(id) ?? id));
        }
      } else if (state === 0) {
        dfs(next);
      }
    }
    stack.pop();
    color.set(nodeId, 2);
  }

  for (const node of nodes) {
    if ((color.get(node.id) ?? 0) === 0) {
      dfs(node.id);
    }
  }
  return cycles;
}

export function traverseSubgraph(
  nodes: GraphNode[],
  edges: GraphEdge[],
  rootExternalKey: string,
  options: TraversalOptions = {}
): SubgraphView {
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const root =
    nodes.find((n) => n.externalKey === rootExternalKey) ??
    nodes.find((n) => n.id === rootExternalKey);

  if (!root) {
    return {
      rootId: '',
      nodes: [],
      edges: [],
      cycles: [],
      truncated: false,
      redactedCount: 0,
      staleCount: 0,
    };
  }

  const direction = options.direction ?? 'BOTH';
  const maxDepth = Math.min(Math.max(1, options.maxDepth ?? DEFAULT_MAX_DEPTH), HARD_MAX_DEPTH);
  const maxNodes = Math.min(Math.max(1, options.maxNodes ?? DEFAULT_MAX_NODES), DEFAULT_MAX_NODES);
  const { outgoing, incoming } = buildAdjacency(edges, options.edgeTypes);

  const visited = new Set<string>([root.id]);
  const includedEdges = new Map<string, GraphEdge>();
  const queue: Array<{ id: string; depth: number }> = [{ id: root.id, depth: 0 }];
  let truncated = false;

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current.depth >= maxDepth) continue;

    const candidateEdges: GraphEdge[] = [];
    if (direction === 'OUTGOING' || direction === 'BOTH') {
      candidateEdges.push(...(outgoing.get(current.id) ?? []));
    }
    if (direction === 'INCOMING' || direction === 'BOTH') {
      candidateEdges.push(...(incoming.get(current.id) ?? []));
    }

    for (const edge of candidateEdges) {
      const neighborId = edge.sourceId === current.id ? edge.targetId : edge.sourceId;
      if (!nodeById.has(neighborId)) continue;
      includedEdges.set(edge.id, edge);
      if (!visited.has(neighborId)) {
        if (visited.size >= maxNodes) {
          truncated = true;
          continue;
        }
        visited.add(neighborId);
        queue.push({ id: neighborId, depth: current.depth + 1 });
      }
    }
  }

  const subNodes = Array.from(visited)
    .map((id) => nodeById.get(id)!)
    .filter(Boolean);
  const subEdges = Array.from(includedEdges.values());

  return {
    rootId: root.id,
    nodes: subNodes,
    edges: subEdges,
    cycles: detectCycles(subNodes, subEdges),
    truncated,
    redactedCount: subNodes.filter((n) => n.provenance.status === 'RESTRICTED').length,
    staleCount: subNodes.filter((n) => n.provenance.status === 'STALE').length,
  };
}

export function findReverseDependents(
  nodes: GraphNode[],
  edges: GraphEdge[],
  changedExternalKey: string,
  maxDepth = 4
): GraphNode[] {
  const view = traverseSubgraph(nodes, edges, changedExternalKey, {
    direction: 'BOTH',
    maxDepth,
  });
  return view.nodes.filter((n) => n.externalKey !== changedExternalKey);
}

export function isEvidenceFresh(node: GraphNode, maxAgeMinutes: number, nowMs = Date.now()): boolean {
  const fetchedMs = Date.parse(node.provenance.fetchedAt);
  if (Number.isNaN(fetchedMs)) return false;
  return nowMs - fetchedMs <= maxAgeMinutes * 60_000;
}
