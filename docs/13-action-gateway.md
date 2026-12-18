# 13 — Subsystem Specification: Action Gateway

## 1. Purpose
Serve as the **controlled, deterministic execution boundary** for all consequential governed actions requested by humans, Rovo Guardian, or MCP-connected agents.

## 2. Responsibilities
- Execute the 12-stage governed lifecycle:
  `Action Requested → Actor Authorized → Intent Validated → Fresh Evidence Collected → Butterfly Simulation → Policy Evaluation → Verdict → Independent Approval (if REVIEW) → Execution-Time Live Revalidation → Controlled Jira Execution → Post-Execution Outcome Verification → Evidence Ledger`.
- Enforce idempotency, replay prevention, execution leases, rate limits, TTL expiration, and cryptographic fingerprint matching (`actionFingerprint` + `evidenceFingerprint`).
- Prevent agents from bypassing policies via generated text, spoofed identities, or tampered parameters.

## 3. Inputs & Outputs
- **`requestGovernedAction(input, trustedCtx)`:**
  - Input: `{ actionType, targetExternalKey, parameters: { transitionId?, transitionName?, comment? }, actorType, agentId?, rationale, idempotencyKey }`
  - Output: `{ actionRequestId, correlationId, decisionId, verdict, status, actionFingerprint, evidenceFingerprint, simulation, remediationPlan, ledgerEntryHash }`
- **`executeApprovedAction(input, trustedCtx)`:**
  - Input: `{ actionRequestId, idempotencyKey, explicitHumanConfirmation?: boolean }`
  - Output: `{ status: 'CONSUMED' | 'BLOCKED' | 'STALE' | 'FAILED', verifiedJiraState?, invalidationDetails?, remediationPlan?, ledgerEntryHash }`

## 4. Domain Models
See `ActionRequest`, `ApprovalRecord`, and `LedgerEntry` in [08-domain-model.md](./08-domain-model.md).

## 5. Interface Contracts
```typescript
export interface ActionGatewayService {
  requestAction(input: RequestActionInput, ctx: TrustedInvocationContext): Promise<RequestActionOutput>;
  executeAction(input: ExecuteActionInput, ctx: TrustedInvocationContext): Promise<ExecuteActionOutput>;
  revalidateAction(actionRequestId: string, ctx: TrustedInvocationContext): Promise<RevalidationResult>;
}
```

## 6. Data Persistence
- `action_requests`, `simulations`, `approvals`, `approval_evidence_refs`, and `evidence_ledger` in Forge SQL.
- `lock:exec:<targetNodeId>` (30s TTL) and `idem:act:<hash>` in Forge KVS.

## 7. Algorithms — Synchronous Execution-Time Revalidation (TOCTOU Defense)
When `executeAction(actionRequestId)` is invoked:
1. **Idempotency Check:** Look up `idem:act:<hash>` in KVS and `action_requests.idempotency_key` in SQL; if already `CONSUMED`, return cached verified outcome without re-executing Jira mutation.
2. **Acquire Execution Lease:** Attempt KVS mutex `lock:exec:<targetNodeId>` (30s TTL). If actively held by another invocation, fail fast with `CONCURRENT_EXECUTION_IN_PROGRESS`.
3. **Trusted Context & State Check:** Load `action_request` and `approvals`. Verify `status === 'APPROVED'` (or `ALLOW`), `now < expiresAt`, and all required approval stages are `APPROVED` with `approverAccountId !== requesterAccountId`.
4. **Fresh Live Evidence Refresh (`asUser()`):** Call Jira REST API v3 directly for `targetExternalKey` and every node in `approval_evidence_refs` + live outgoing/incoming `issuelinks`. Update graph cache.
5. **Recompute Fingerprints & Re-Simulate:** Recompute `liveActionFingerprint` and `liveEvidenceFingerprint`. Run Butterfly + Policy Engine on live state.
6. **Hard Gate:**
   - If `liveEvidenceFingerprint !== storedApproval.evidenceFingerprint` OR live policy verdict !== `ALLOW` (excluding the already-satisfied approval clause):
     - Atomically mark `approval.decision = 'STALE'` and `action_request.status = 'STALE'`.
     - Upsert `STALE_APPROVAL` Integrity Finding.
     - Append `EXECUTION_BLOCKED` to Evidence Ledger.
     - Release KVS lease and return `BLOCKED` + fresh Butterfly impact + Remediation Plan.
7. **Controlled Jira Transition (`asUser()`):** Call `POST /rest/api/3/issue/{key}/transitions` with validated `transitionId`.
8. **Outcome Verification:** Call `GET /rest/api/3/issue/{key}?fields=status` and verify live Jira status matches the intended destination status.
9. **Finalize:** Transition `action_request.status = 'CONSUMED'`, `approval.decision = 'CONSUMED'`, append `EXECUTION_VERIFIED` to Evidence Ledger, release KVS lease.

## 8. State Transitions
See [diagrams/approval-state-machine.md](./diagrams/approval-state-machine.md) and [diagrams/action-gateway-sequence.md](./diagrams/action-gateway-sequence.md).

## 9. Failure Modes
| Failure Mode | Handling |
| :--- | :--- |
| Jira REST 403 Forbidden during live refresh | Caller lacks Jira permission → fails closed (`BLOCK: INSUFFICIENT_JIRA_PERMISSION`); logged to Ledger. |
| Jira REST 400/500 during transition | Lease released; `action_request.status = 'FAILED'`; exact error recorded in Ledger; never marked `CONSUMED`. |
| Duplicate agent retry with same `idempotencyKey` | Returns original outcome cleanly without double-transitioning. |
| Rate limit breach (>10 governed requests/min per agent/user) | Throttled with `RATE_LIMIT_EXCEEDED` and logged as a potential rogue-agent spike. |

## 10. Security Considerations
- **Actor Identity:** `requesterAccountId` comes exclusively from Forge `context.accountId`. Agent metadata (`agentId`, `actorType`) is tracked distinctly and cannot impersonate human reviewers.
- **No Text-Based Overrides:** Free-text `rationale` or Jira comments are never parsed as authorization directives.
- **Residual Race Window:** Explicitly documents the sub-second cross-system window between Step 4 (Jira GET) and Step 7 (Jira POST); Step 8 post-verification detects any external interference immediately.

## 11. Performance Constraints
- End-to-end execution target `< 2.5s` (well inside 25s UI resolver / 55s Rovo action timeouts).

## 12. Dependencies
- Depends on `JiraAdapter`, `ButterflyEngine`, `PolicyEngine`, `RemediationPlanner`, `ApprovalService`, `LedgerService`, `KvsLockAdapter`.

## 13. Testing Requirements
- Integration tests covering all 4 phases of the flagship sequence (initial REVIEW, approval, reopen → live revalidation BLOCK, remediate → verified CONSUMED).
- Security tests: replay attempt, parameter swap after approval, self-approval attempt, concurrent execution lease collision.

## 14. Acceptance Criteria
- Blocks execution synchronously when `SEC-42` reopens even if the async Jira event has been delayed or dropped.
- Executes real Jira transition and verifies resulting issue status on live dev site.
