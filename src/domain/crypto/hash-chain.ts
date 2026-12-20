// Tamper-evident append-only SHA-256 hash chain for the AEGIS Evidence Ledger.
// Pure domain module (zero @forge/* imports).

import type { ChainVerificationResult, LedgerEntry } from '../../shared/types';
import { canonicalStringify } from './canonical';
import { sha256Hex } from './fingerprints';

export const GENESIS_HASH = '0'.repeat(64);

export function computeLedgerEntryHash(
  prevHash: string,
  entry: Omit<LedgerEntry, 'prevHash' | 'entryHash'>
): string {
  const canonical = canonicalStringify({
    seq: entry.seq,
    id: entry.id,
    correlationId: entry.correlationId,
    eventType: entry.eventType,
    actorAccountId: entry.actorAccountId,
    actorDisplayName: entry.actorDisplayName,
    actorType: entry.actorType,
    agentId: entry.agentId ?? null,
    targetExternalKey: entry.targetExternalKey ?? null,
    actionRequestId: entry.actionRequestId ?? null,
    verdict: entry.verdict ?? null,
    actionFingerprint: entry.actionFingerprint ?? null,
    evidenceFingerprint: entry.evidenceFingerprint ?? null,
    policyVersions: [...entry.policyVersions].sort((a, b) =>
      `${a.slug}:${a.version}`.localeCompare(`${b.slug}:${b.version}`)
    ),
    payload: entry.payload,
    createdAt: entry.createdAt,
  });
  return sha256Hex(`${prevHash}|${canonical}`);
}

export function verifyHashChain(entries: LedgerEntry[]): ChainVerificationResult {
  const ordered = [...entries].sort((a, b) => a.seq - b.seq);
  let expectedPrev = GENESIS_HASH;

  for (const entry of ordered) {
    if (entry.prevHash !== expectedPrev) {
      return {
        valid: false,
        checkedCount: ordered.length,
        firstBrokenSeq: entry.seq,
        latestHash: ordered[ordered.length - 1]?.entryHash ?? GENESIS_HASH,
        verifiedAt: new Date().toISOString(),
      };
    }
    const { prevHash, entryHash, ...rest } = entry;
    const recomputed = computeLedgerEntryHash(prevHash, rest);
    if (recomputed !== entryHash) {
      return {
        valid: false,
        checkedCount: ordered.length,
        firstBrokenSeq: entry.seq,
        latestHash: ordered[ordered.length - 1]?.entryHash ?? GENESIS_HASH,
        verifiedAt: new Date().toISOString(),
      };
    }
    expectedPrev = entryHash;
  }

  return {
    valid: true,
    checkedCount: ordered.length,
    latestHash: expectedPrev,
    verifiedAt: new Date().toISOString(),
  };
}
