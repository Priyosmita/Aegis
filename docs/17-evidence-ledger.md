# 17 — Subsystem Specification: Evidence Ledger

## 1. Purpose
Provide a searchable, exportable, hash-chained, tamper-evident decision record capturing every governance request, simulation, policy evaluation, approval, invalidation, execution attempt, and verified outcome.

> **Honesty Invariant:** AEGIS describes the Evidence Ledger as a **hash-chained tamper-evident application audit ledger** backed by installation-isolated Forge SQL — NEVER as hardware-immutable WORM storage or certified regulatory compliance.

## 2. Responsibilities
- Record structured, attributable `LedgerEntry` events across all governance subsystems.
- Maintain per-installation SHA-256 hash chaining (`prevHash → entryHash`) over canonical JSON payloads.
- Provide `verifyChainIntegrity()` diagnostics to detect unexpected record modification or deletion.
- Support filtered timeline search (by `correlationId`, `targetExternalKey`, `actorType`, `verdict`, `eventType`, date range) and downloadable JSON / CSV audit exports.

## 3. Inputs & Outputs
- **`append(event)`:** `{ correlationId, eventType, actorAccountId, actorType, agentId?, targetExternalKey?, actionRequestId?, verdict?, actionFingerprint?, evidenceFingerprint?, policyVersions, payload }` → `LedgerEntry`
- **`query(filter)`:** `{ correlationId?, targetExternalKey?, actorType?, verdict?, fromIso?, toIso?, limit, cursor? }` → `Paginated<LedgerEntry>`
- **`export(filter, format: 'JSON' | 'CSV')`:** → `{ filename, mimeType, content, chainIntegritySummary }`
- **`verifyChainIntegrity(cloudId)`:** → `{ valid: boolean, checkedCount: number, firstBrokenSeq?: number, latestHash: string }`

## 4. Domain Models
Supported `eventType` values:
`ACTION_REQUESTED` | `SIMULATION_COMPLETED` | `POLICY_EVALUATED` | `APPROVAL_GRANTED` | `APPROVAL_REJECTED` | `APPROVAL_REVOKED` | `APPROVAL_INVALIDATED` | `EXECUTION_BLOCKED` | `EXECUTION_STARTED` | `EXECUTION_VERIFIED` | `EXECUTION_FAILED` | `FINDING_OPENED` | `FINDING_RESOLVED` | `POLICY_CREATED` | `POLICY_PUBLISHED` | `SECURITY_VIOLATION_ATTEMPT`.

## 5. Interface Contracts
```typescript
export interface EvidenceLedgerService {
  append(input: LedgerAppendInput, cloudId: string): Promise<LedgerEntry>;
  query(filter: LedgerQueryFilter, ctx: TrustedInvocationContext): Promise<LedgerPage>;
  exportAudit(filter: LedgerQueryFilter, format: 'JSON' | 'CSV', ctx: TrustedInvocationContext): Promise<AuditExport>;
  verifyChain(cloudId: string): Promise<ChainVerificationResult>;
}
```

## 6. Data Persistence
- Forge SQL `evidence_ledger` table ([09-data-architecture.md](./09-data-architecture.md)), monotonically ordered by `seq BIGINT AUTO_INCREMENT`.
- No `UPDATE` or `DELETE` methods exist on `LedgerRepository` (except explicit retention-pruning admin action which emits a signed retention checkpoint entry).

## 7. Algorithms — Canonical SHA-256 Hash Chain
1. Genesis `prevHash` for an installation is `0000...0000` (64 hex zeros).
2. Read latest `entry_hash` (`SELECT entry_hash FROM evidence_ledger WHERE cloud_id = ? ORDER BY seq DESC LIMIT 1`).
3. Construct canonical string:
   `canonical = canonicalJson({ id, cloudId, correlationId, eventType, actorAccountId, actorType, agentId, targetExternalKey, actionRequestId, verdict, actionFingerprint, evidenceFingerprint, policyVersions, payload, createdAt })`
4. Compute `entryHash = sha256Hex(prevHash + '|' + canonical)`.
5. Insert row (using KVS short lock `lock:ledger:<cloudId>` during concurrent bursts to preserve strict linear chain order).
6. `verifyChain()` iterates rows in `seq ASC` order and re-derives every `entryHash`, asserting `row.prevHash === expectedPrevHash` and `row.entryHash === recomputedHash`.

## 8. State Transitions
Append-only immutable log entries (no mutation state transitions).

## 9. Failure Modes
- **Ledger Write Failure During Execution:** Action Gateway MUST fail closed or flag `LEDGER_WRITE_ERROR` — never silently drop execution audit entries.
- **Chain Contention Under High Concurrency:** Short KVS retry loop (3 retries, 50ms jitter) ensures linear `prevHash` chaining.

## 10. Security Considerations
- **Permission-Aware Redaction on Read/Export:** Ledger payloads store structural keys, fingerprints, policy IDs, and verdicts — never raw Jira descriptions/comments or secrets. Restricted target metadata is redacted for non-privileged viewers; full audit export requires `AUDITOR` or `GOVERNANCE_ADMIN` role.
- Never log OAuth tokens, Forge secrets, or PII beyond Atlassian `accountId`.

## 11. Performance Constraints
- Append `< 60ms`; paginated timeline query (`limit <= 50`) `< 100ms`; chain verification scans in chunks of 200 rows (`< 1s` for 2,000 entries).

## 12. Dependencies
- Depends on `CanonicalCrypto` (`node:crypto` SHA-256), `StorageSqlAdapter`, `KvsLockAdapter`.

## 13. Testing Requirements
- Unit tests: canonical JSON key-order invariance, hash chain verification passes on valid chain and detects any 1-byte mutation or deleted middle row.
- Export tests: CSV escaping (including formula-injection sanitization for leading `=`, `+`, `-`, `@` cells!).

## 14. Acceptance Criteria
- Displays the complete, correlated 15-step MeridianPay decision timeline with verifiable green hash-chain integrity badge and downloadable JSON/CSV export.
