// Unit tests for pure crypto, graph, Kleene 3-valued policy, and Butterfly engines.

import { describe, expect, it } from 'vitest';
import {
  GENESIS_HASH,
  canonicalStringify,
  computeActionFingerprint,
  computeLedgerEntryHash,
  verifyHashChain,
} from '../../src/domain/crypto';
import { detectCycles, traverseSubgraph } from '../../src/domain/graph';
import { evaluatePolicy, kleeneAnd, kleeneNot, kleeneOr } from '../../src/domain/policy';
import { runButterflySimulation } from '../../src/domain/butterfly';
import { compareButterflyScenarios } from '../../src/domain/butterfly/compare';
import { detectPolicyConflicts } from '../../src/domain/policy/conflicts';
import { InMemoryAegisRepository } from '../../src/adapters/storage-kvs/memory-repo';
import { AegisGovernanceService } from '../../src/application/governance-service';
import { buildMeridianPayState } from '../../src/shared/fixtures/meridianpay';

describe('Crypto & Hash Chain (BE-01)', () => {
  it('canonicalStringify is invariant to object key insertion order', () => {
    expect(canonicalStringify({ b: 2, a: 1, c: { y: true, x: false } })).toBe(
      canonicalStringify({ c: { x: false, y: true }, a: 1, b: 2 })
    );
  });

  it('computeActionFingerprint matches regardless of parameter order', () => {
    const a = computeActionFingerprint({
      cloudId: 'c1',
      actionType: 'JIRA_TRANSITION_ISSUE',
      targetExternalKey: 'REL-101',
      parameters: { transitionName: 'Approved', note: 'ok' },
    });
    const b = computeActionFingerprint({
      cloudId: 'c1',
      actionType: 'JIRA_TRANSITION_ISSUE',
      targetExternalKey: 'REL-101',
      parameters: { note: 'ok', transitionName: 'Approved' },
    });
    expect(a).toBe(b);
    expect(a).toHaveLength(64);
  });

  it('verifyHashChain detects 1-byte tampering', () => {
    const base = {
      seq: 1,
      id: 'led-0001',
      correlationId: 'c1',
      eventType: 'POLICY_PUBLISHED' as const,
      actorAccountId: 'acc-1',
      actorDisplayName: 'Admin',
      actorType: 'HUMAN' as const,
      policyVersions: [],
      payload: { msg: 'clean' },
      createdAt: '2026-12-20T00:00:00.000Z',
    };
    const valid = [
      { ...base, prevHash: GENESIS_HASH, entryHash: computeLedgerEntryHash(GENESIS_HASH, base) },
    ];
    expect(verifyHashChain(valid).valid).toBe(true);

    const tampered = [{ ...valid[0], payload: { msg: 'tampered' } }];
    expect(verifyHashChain(tampered).valid).toBe(false);
    expect(verifyHashChain(tampered).firstBrokenSeq).toBe(1);
  });
});

describe('Graph Engine (BE-02)', () => {
  it('detects cycles without infinite recursion', () => {
    const state = buildMeridianPayState('test-cloud');
    const cyclicEdges = [
      ...state.edges,
      {
        id: 'edge-cycle',
        cloudId: 'test-cloud',
        sourceId: 'node-infra-09',
        targetId: 'node-rel-101',
        edgeType: 'BLOCKS' as const,
        metadata: {},
        provenance: { source: 'DEMO_SYNTHETIC' as const, sourceId: 'cyc', fetchedAt: state.lastSyncedAt, status: 'VERIFIED' as const, confidence: 1 },
        updatedAt: state.lastSyncedAt,
      },
    ];
    const sub = traverseSubgraph(state.nodes, cyclicEdges, 'REL-101', { maxDepth: 6 });
    expect(sub.nodes.length).toBeGreaterThanOrEqual(3);
    expect(detectCycles(state.nodes, cyclicEdges).length).toBeGreaterThan(0);
  });
});

describe('Kleene 3-Valued Policy Engine (BE-04)', () => {
  it('enforces Kleene truth tables', () => {
    expect(kleeneAnd(['TRUE', 'UNKNOWN'])).toBe('UNKNOWN');
    expect(kleeneAnd(['FALSE', 'UNKNOWN'])).toBe('FALSE');
    expect(kleeneOr(['TRUE', 'UNKNOWN'])).toBe('TRUE');
    expect(kleeneOr(['FALSE', 'UNKNOWN'])).toBe('UNKNOWN');
    expect(kleeneNot('UNKNOWN')).toBe('UNKNOWN');
  });

  it('fails closed on RESTRICTED dependency (INC-77 -> UNKNOWN -> BLOCK)', () => {
    const state = buildMeridianPayState('test-cloud');
    const inc77 = state.nodes.find((n) => n.externalKey === 'INC-77')!;
    const polInc = state.policies.find((p) => p.slug === 'POL-INC-001')!;
    const result = evaluatePolicy(polInc, {
      targetNode: inc77,
      nodes: state.nodes,
      edges: state.edges,
    });
    expect(result.value).toBe('UNKNOWN');
    expect(result.verdictContribution).toBe('BLOCK');
  });
});

describe('Butterfly Counterfactual Engine (BE-05)', () => {
  it('never mutates frozen input nodes or edges', () => {
    const state = buildMeridianPayState('test-cloud');
    const frozenNodes = Object.freeze(state.nodes.map((n) => Object.freeze({ ...n })));
    const frozenEdges = Object.freeze(state.edges.map((e) => Object.freeze({ ...e })));
    const sim = runButterflySimulation({
      cloudId: 'test-cloud',
      targetExternalKey: 'REL-101',
      actionType: 'JIRA_TRANSITION_ISSUE',
      targetTransitionName: 'Approved',
      nodes: frozenNodes,
      edges: frozenEdges,
      policies: state.policies,
    });
    expect(sim.verdict).toBe('REVIEW');
    expect(sim.evidenceFingerprint).toHaveLength(64);
    expect(frozenNodes.find((n) => n.externalKey === 'REL-101')?.statusName).toBe('Ready for Approval');
  });

  it('compares multiple scenarios and ranks lowest risk first', () => {
    const state = buildMeridianPayState('test-cloud');
    const cmp = compareButterflyScenarios({
      cloudId: 'test-cloud',
      scenarios: [
        { targetExternalKey: 'INC-77', actionType: 'JIRA_CLOSE_INCIDENT', targetTransitionName: 'Closed' },
        { targetExternalKey: 'REL-101', actionType: 'JIRA_TRANSITION_ISSUE', targetTransitionName: 'Approved' },
      ],
      nodes: state.nodes,
      edges: state.edges,
      policies: state.policies,
    });
    expect(cmp.scenarios).toHaveLength(2);
    expect(cmp.recommendedIndex).toBe(1);
    expect(cmp.scenarios[cmp.recommendedIndex].verdict).toBe('REVIEW');
  });
});

describe('Policy Conflicts, CSV Export & Agent Harness (BE-07 / BE-10 / BE-13)', () => {
  it('detects overlapping published policies with differing failure posture', () => {
    const state = buildMeridianPayState('test-cloud');
    const conflicts = detectPolicyConflicts(state.policies);
    expect(conflicts.length).toBeGreaterThanOrEqual(1);
    expect(conflicts.some((c) => c.policyBSlug === 'POL-SOD-001')).toBe(true);
  });

  it('neutralizes CSV formula injection in ledger exports and runs prompt-injection harness safely', async () => {
    const repo = new InMemoryAegisRepository();
    const svc = new AegisGovernanceService(repo);
    const caller = { cloudId: 'test-cloud', accountId: 'acc-dev1-rel', displayName: 'Aarav Mehta' };

    const harness = await svc.runAgentHarnessTool(caller, 'aegis-prompt-injection-test', 'mcp-meridian-release-bot');
    expect(harness.verdict).toBe('REVIEW');

    const state = await repo.loadState('test-cloud');
    state.ledger[0].actorDisplayName = '=cmd|"/C calc"!A0';
    await repo.saveState('test-cloud', state);

    const csv = await svc.exportEvidenceLedger(caller, 'CSV');
    expect(csv.content).toContain(`"'=cmd|`);
    expect(csv.chainIntegritySummary.checkedCount).toBeGreaterThanOrEqual(2);
  });
});
