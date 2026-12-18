# ADR-006: Cryptographically Action-Bound & Evidence-Bound Approvals

- **Status:** Accepted
- **Date:** 2026-12-18
- **Owners:** Dev 1

## Context

In typical Jira approval add-ons, an "approval" is stored as a simple flag (`approved: true`) on an issue. This fails catastrophically under two real-world conditions:
1. **Parameter Tampering / Approval Reuse:** An approval granted to move `REL-101` to *Staging* is reused to move it to *Production* or to execute a different action.
2. **State Drift / TOCTOU (Time-of-Check to Time-of-Use):** A release is approved when its linked Security review `SEC-42` is *Done*. Ten minutes later, `SEC-42` reopens due to a newly discovered vulnerability. Even if asynchronous event delivery is delayed, the original approval must never authorize execution against the new unsafe state.

## Decision

Every AEGIS approval is cryptographically bound to **both** the exact requested action and the exact relevant organizational state snapshot via canonical SHA-256 fingerprints:

1. **`actionFingerprint`:**
   `SHA-256(canonicalJson({ installationId, actionType, targetResourceId, targetTransitionId, parameters, policyBundleFingerprint }))`
2. **`evidenceFingerprint`:**
   `SHA-256(canonicalJson({ relevantNodes: sorted([id, statusId, statusCategory, updatedAt, versionHash]), relevantEdges: sorted([sourceId, targetId, edgeType]), policyVersions: sorted([policyId, version]) }))`
3. **Separation of Duties:** Server-side enforcement requires `approverAccountId !== requesterAccountId` (derived strictly from Forge `context.accountId`) for all policies specifying `requireIndependentApproval: true`.
4. **TTL & Single-Use Consumption:** Every approval carries `expiresAt` (default 24h, configurable per policy) and transitions atomically `APPROVED` → `CONSUMED` upon execution (preventing replay).
5. **Dual-Layer Invalidation:**
   - **Proactive (Integrity Radar):** When a Jira/Confluence event updates any node/edge referenced in an active approval's `evidenceDependencies`, Radar marks the approval `STALE` and creates an Integrity Finding.
   - **Synchronous Execution-Time Revalidation (Action Gateway):** Immediately before executing the Jira transition, the gateway fetches fresh live Jira state, recomputes `evidenceFingerprint`, and rejects execution (`BLOCK: STALE_APPROVAL`) if the hash differs — even if the async event has not arrived yet!

## Alternatives Considered

- **Boolean Jira custom field approval:** Vulnerable to direct field edits, parameter reuse, and stale state. **Rejected.**
- **Relying solely on async event invalidation:** Vulnerable to Forge event delivery lag between dependency reopen and agent execution attempt. **Rejected; supplemented by synchronous live revalidation.**

## Consequences

- **Positive:** Eliminates approval replay, parameter substitution, self-approval, and async-event TOCTOU windows within AEGIS's control.
- **Residual Risk (Documented):** A tiny sub-second race window still exists between AEGIS's live Jira read and the subsequent Jira `POST /transitions` write (cross-system atomicity is impossible in Jira Cloud REST API). Mitigated via post-execution verification and Evidence Ledger recording.
