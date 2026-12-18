# 16 — Subsystem Specification: Approval Center & Authorization System

> **Visual Reference:** See [diagrams/approval-state-machine.md](./diagrams/approval-state-machine.md) and [ADR-006](./decisions/ADR-006-action-and-evidence-bound-approvals.md).

## 1. Purpose
Provide an independent, cryptographically state-bound authorization workflow for sensitive actions with separation of duties, multi-stage approvals, expiration, revocation, stale detection, and controlled exceptions.

## 2. Responsibilities
- Manage pending, approved, rejected, stale, revoked, expired, and consumed approval records.
- Enforce server-side **Separation of Duties (SoD)**: requester cannot approve their own high-risk action.
- Enforce role eligibility (`SECURITY_REVIEWER`, `QA_APPROVER`, `RELEASE_APPROVER`, `GOVERNANCE_ADMIN`) via server-side `role_assignments`.
- Bind every approval to `actionFingerprint`, `evidenceFingerprint`, and explicit `approval_evidence_refs` rows for fast Radar invalidation.
- Support multi-stage sequential/parallel reviewer requirements (e.g., Security Lead + Release Manager).
- Support controlled time-bound exceptions where explicitly enabled by policy.

## 3. Inputs & Outputs
- **`submitDecision(input, ctx)`:** `{ approvalId, decision: 'APPROVED' | 'REJECTED', rationale }` → `{ approval, actionRequestStatus, ledgerEntryHash }`
- **`revokeApproval(input, ctx)`:** `{ approvalId, reason }` → `{ approval, actionRequestStatus, ledgerEntryHash }`
- **`listApprovals(filter, ctx)`:** `{ status?, role?, targetExternalKey?, assignedToMe? }` → `Paginated<ApprovalQueueItem>`

## 4. Domain Models
See `ActionRequest`, `ApprovalRecord`, and `GovernanceRoleAssignment` in [08-domain-model.md](./08-domain-model.md).

## 5. Interface Contracts
```typescript
export interface ApprovalService {
  createStagesForRequest(req: ActionRequest, requiredRoles: string[], evidenceNodeIds: string[]): Promise<ApprovalRecord[]>;
  approve(approvalId: string, rationale: string, ctx: TrustedInvocationContext): Promise<ApprovalDecisionResult>;
  reject(approvalId: string, rationale: string, ctx: TrustedInvocationContext): Promise<ApprovalDecisionResult>;
  revoke(approvalId: string, reason: string, ctx: TrustedInvocationContext): Promise<ApprovalDecisionResult>;
  invalidateForEvidenceDrift(approvalIds: string[], reason: string, triggerEventId?: string): Promise<number>;
  sweepExpiredApprovals(cloudId: string, nowIso: string): Promise<number>;
}
```

## 6. Data Persistence
- Forge SQL `approvals`, `approval_evidence_refs`, `action_requests`, `role_assignments`, and `evidence_ledger`.

## 7. Algorithms
1. **Approval Decision Validation:**
   - Derive `callerAccountId` strictly from Forge `ctx.accountId`.
   - Assert `approval.decision === 'PENDING'` and `now < actionRequest.expiresAt`.
   - Assert `callerAccountId !== actionRequest.requesterAccountId` whenever `requireIndependentApproval === true` (throws `SOD_VIOLATION` and logs security event to Ledger!).
   - Assert caller holds `approval.requiredRole` or `GOVERNANCE_ADMIN` in `role_assignments`.
   - **Pre-Sign-Off Freshness Check:** Re-verify current graph node hashes against `approval.evidenceFingerprint`; if evidence already drifted before reviewer clicked Approve, reject sign-off with `STALE_BEFORE_APPROVAL` and prompt fresh simulation!
   - Persist `APPROVED`, check if all stages for `actionRequestId` are `APPROVED`; if so, promote `action_request.status = 'APPROVED'`.
   - Append `APPROVAL_GRANTED` (or `APPROVAL_REJECTED`) to Evidence Ledger.
2. **Stale Invalidation:** Called by Integrity Radar or Action Gateway when any node in `approval_evidence_refs` drifts; marks `approval.decision = 'STALE'` and `action_request.status = 'STALE'`.

## 8. State Transitions
See [diagrams/approval-state-machine.md](./diagrams/approval-state-machine.md).

## 9. Failure Modes
- **Demo Single-Account Friction:** On a 1-user Jira dev site, a developer testing locally might try to approve their own request. **Security rule:** NEVER silently disable SoD in production or default config! Support a clearly flagged **"Second Test Account"** workflow (preferred — 2 contributors already exist on the dev site!) OR an explicitly audited `DEMO_SIMULATED_REVIEWER` mode only in synthetic fixture tests, never in live enforcement.

## 10. Security Considerations
- Agents (`ROVO_AGENT`, `MCP_AGENT`) are **strictly forbidden** from calling `approve()` — human reviewers only!
- Rationale is mandatory for both rejections and controlled exceptions (`min 10 chars`).
- Every approval displays full inspectable evidence (simulation summary, policy versions, `evidenceFingerprint`) inside Approval Center so reviewers never rubber-stamp blind requests.

## 11. Performance Constraints
- Queue load `< 150ms` via indexed `(cloud_id, decision)` query; pre-sign-off freshness check `< 600ms`.

## 12. Dependencies
- Depends on `StorageSqlAdapter`, `JiraAdapter` (freshness check), `LedgerService`, `AuthzService`.

## 13. Testing Requirements
- Unit + security tests: SoD rejection, unauthorized role rejection, expired approval rejection, agent-attempting-approval rejection, multi-stage partial vs complete approval, stale-before-approval rejection.

## 14. Acceptance Criteria
- Dev 1 (or Rovo Agent) requests `REL-101` release approval → Dev 2 (independent `SECURITY_REVIEWER`) inspects Butterfly evidence and approves → Approval Center shows `APPROVED` with `actionFingerprint` & `evidenceFingerprint` → reopening `SEC-42` visibly flips status to `STALE`.
