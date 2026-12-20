// Cryptographic fingerprints using Node's native node:crypto SHA-256.
// Zero external dependencies; pure deterministic domain logic.

import { createHash } from 'node:crypto';
import type { ActionType, GraphNode } from '../../shared/types';
import { canonicalStringify } from './canonical';

export function sha256Hex(input: string): string {
  return createHash('sha256').update(input, 'utf8').digest('hex');
}

export function computeActionFingerprint(input: {
  cloudId: string;
  actionType: ActionType;
  targetExternalKey: string;
  parameters: Record<string, unknown>;
}): string {
  const canonical = canonicalStringify({
    cloudId: input.cloudId,
    actionType: input.actionType,
    targetExternalKey: input.targetExternalKey,
    parameters: input.parameters,
  });
  return sha256Hex(`action:${canonical}`);
}

export function computeEvidenceFingerprint(input: {
  cloudId: string;
  targetExternalKey: string;
  nodes: GraphNode[];
  policyVersions: Array<{ slug: string; version: number }>;
}): string {
  const nodeSnapshot = [...input.nodes]
    .sort((a, b) => a.externalKey.localeCompare(b.externalKey))
    .map((n) => ({
      key: n.externalKey,
      statusName: n.statusName ?? null,
      statusCategory: n.statusCategory ?? null,
      provenanceStatus: n.provenance.status,
      sourceVersion: n.provenance.sourceVersion ?? null,
    }));

  const policySnapshot = [...input.policyVersions].sort((a, b) =>
    `${a.slug}:${a.version}`.localeCompare(`${b.slug}:${b.version}`)
  );

  const canonical = canonicalStringify({
    cloudId: input.cloudId,
    targetExternalKey: input.targetExternalKey,
    nodes: nodeSnapshot,
    policyVersions: policySnapshot,
  });
  return sha256Hex(`evidence:${canonical}`);
}

export function computePolicyHash(input: {
  slug: string;
  version: number;
  ast: unknown;
  enforcement: string;
  onFailure: string;
  onUnknown: string;
}): string {
  return sha256Hex(`policy:${canonicalStringify(input)}`);
}
