# AEGIS — Shared Contracts & Platform Invariants Quick Index

> Full specifications: `docs/08-domain-model.md`, `docs/09-data-architecture.md`, `docs/20-api-contracts.md`.

## 1. Immutable Forge Identity
- **App ID:** `ari:cloud:ecosystem::app/8189a387-d72a-4b40-99ab-79e594cb5ac4`
- **Runtime:** `nodejs26.x`, `arm64`, target `memoryMB: 512`
- **P0 Scopes:** `read:jira-work`, `write:jira-work`, `read:jira-user`, `storage:app`
- **P1 Scopes (Conditional):** `read:page:confluence`, `read:space:confluence`

## 2. Canonical Shared Types (`src/shared/`)
- **Epistemic / Provenance:** `VERIFIED | INFERRED | STALE | MISSING | RESTRICTED`
- **Policy Logic:** Kleene 3-valued `TRUE | FALSE | UNKNOWN` (`onUnknown` ONLY `'BLOCK' | 'REVIEW'`)
- **Verdicts:** `ALLOW | REVIEW | BLOCK`
- **Coverage Tiers:** `PREVENTIVE | DETECTIVE | ADVISORY | UNSUPPORTED`
- **Action Request States:** `EVALUATING | BLOCKED | PENDING_APPROVAL | APPROVED | REJECTED | STALE | EXPIRED | REVOKED | EXECUTING | CONSUMED | FAILED`
- **Resolver Envelope:** `{ ok: true, data, correlationId, serverTimeIso }` | `{ ok: false, error: { code, message, details?, retryable }, correlationId, serverTimeIso }`

## 3. Cryptographic Fingerprints (`src/domain/crypto/`)
- `actionFingerprint = sha256(canonicalJson({ installationId, actionType, targetResourceId, targetTransitionId, parameters, policyBundleFingerprint }))`
- `evidenceFingerprint = sha256(canonicalJson({ relevantNodes, relevantEdges, policyVersions }))`
- `ledgerEntryHash = sha256(prevHash + '|' + canonicalJson(immutableEntryFields))`

## 4. Rovo / MCP Tool Names (8 Shared Tools)
`aegis-inspect-graph`, `aegis-simulate-action`, `aegis-evaluate-policy`, `aegis-plan-remediation`, `aegis-explain-decision`, `aegis-list-findings`, `aegis-request-governed-action`, `aegis-execute-approved-action`.
