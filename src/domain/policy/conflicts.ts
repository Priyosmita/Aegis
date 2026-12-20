// Deterministic Policy Conflict Detector (BE-13).
// Identifies overlapping PUBLISHED policies whose scope collides with conflicting actions.
// Zero @forge/* imports.

import type { Policy } from '../../shared/types';

export interface PolicyConflict {
  policyASlug: string;
  policyBSlug: string;
  overlappingProjects: string[];
  overlappingStatuses: string[];
  reason: string;
  severity: 'HIGH' | 'MEDIUM';
}

function intersect(a: string[], b: string[]): string[] {
  if (a.length === 0 || b.length === 0) return [];
  const setB = new Set(b);
  return a.filter((x) => setB.has(x));
}

export function detectPolicyConflicts(policies: readonly Policy[]): PolicyConflict[] {
  const active = policies.filter((p) => p.lifecycleStatus === 'PUBLISHED');
  const conflicts: PolicyConflict[] = [];

  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i];
      const b = active[j];
      const projOverlap = intersect(a.scope.projectKeys, b.scope.projectKeys);
      const statusOverlap = intersect(a.scope.targetStatuses, b.scope.targetStatuses);
      const actionOverlap = intersect(a.scope.actionTypes, b.scope.actionTypes);

      if (projOverlap.length === 0 || statusOverlap.length === 0 || actionOverlap.length === 0) {
        continue;
      }

      if (a.onFailure !== b.onFailure || a.onUnknown !== b.onUnknown || a.enforcement !== b.enforcement) {
        conflicts.push({
          policyASlug: a.slug,
          policyBSlug: b.slug,
          overlappingProjects: projOverlap,
          overlappingStatuses: statusOverlap,
          reason: `Overlapping scope on [${projOverlap.join(', ')}] → [${statusOverlap.join(', ')}] with differing failure/enforcement posture (${a.enforcement}/${a.onFailure} vs ${b.enforcement}/${b.onFailure}).`,
          severity: a.enforcement === 'MANDATORY' && b.enforcement === 'MANDATORY' ? 'HIGH' : 'MEDIUM',
        });
      }
    }
  }
  return conflicts;
}
