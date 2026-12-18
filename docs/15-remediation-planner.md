# 15 — Subsystem Specification: Remediation Planner

## 1. Purpose
Transform opaque governance rejections (`BLOCK` / `REVIEW`) into concrete, ranked, deterministic resolution paths showing *what* failed, *who* owns each prerequisite, and *in what exact order* the organization must resolve them so the action can legitimately succeed.

## 2. Responsibilities
- Inspect every failed (`FALSE`) and indeterminate (`UNKNOWN`) policy clause from a `SimulationResult`.
- Discover unresolved prerequisite nodes, missing approvals, stale evidence, or drifted Confluence policies.
- Identify responsible owners (assignee / project lead / required governance role holders).
- Rank candidate remediation plans using bounded deterministic search and compare alternative safe operations.
- Support authorized creation of follow-up Jira remediation tasks (`JIRA_CREATE_REMEDIATION_TASK`) with user confirmation.
- **Hard Invariant:** NEVER fabricate evidence, forge approvals, or recommend bypassing mandatory policies.

## 3. Inputs & Outputs
- **Inputs:** `RemediationInput { simulation: SimulationResult, snapshot: GraphSnapshot, roleAssignments: GovernanceRoleAssignment[] }`
- **Outputs:** `RemediationPlan { planId, canUnblock: boolean, paths: RemediationPath[], missingEvidenceActions: EvidenceRefreshStep[], summary: string }`

## 4. Domain Models
```typescript
export interface RemediationStep {
  order: number;
  stepType:
    | 'RESOLVE_DEPENDENCY'
    | 'OBTAIN_INDEPENDENT_APPROVAL'
    | 'REFRESH_STALE_EVIDENCE'
    | 'RESOLVE_POLICY_DRIFT'
    | 'REQUEST_ACCESS_OR_ESCALATE'
    | 'ALTERNATIVE_ACTION';
  targetExternalKey?: string;
  description: string;
  responsibleAccountIds: string[]; // Redacted if target node is RESTRICTED
  requiredRole?: string;
  blockingPolicyId: string;
  verifiableCondition: string;     // e.g., "SEC-42 statusCategory == 'done'"
  estimatedEffortWeight: number;   // Deterministic hop/complexity weight
}

export interface RemediationPath {
  pathId: string;
  title: string;
  strategy: 'DIRECT_PREREQUISITE_RESOLUTION' | 'SCOPED_RE_APPROVAL' | 'CONTROLLED_EXCEPTION';
  steps: RemediationStep[];
  totalWeight: number;
  satisfiesAllMandatory: boolean;
}
```

## 5. Interface Contracts
```typescript
export interface RemediationPlanner {
  plan(input: RemediationInput): RemediationPlan;
}
```

## 6. Data Persistence
- Serialized inside `simulations.remediation_json` in Forge SQL for historical explainability.

## 7. Algorithms — Bounded Deterministic Prerequisite Search
1. **Clause Decomposition:** Extract leaf clauses from `PolicyEvaluationResult` whose `value !== 'TRUE'`:
   - `ALL_LINKED_MATCH` failed on `[SEC-42, QA-18]` → generate `RESOLVE_DEPENDENCY` step per failing node (ordered by topological dependency depth so root blockers come first!).
   - `ALL_LINKED_MATCH` returned `UNKNOWN` due to `STALE` → generate `REFRESH_STALE_EVIDENCE` step.
   - `ALL_LINKED_MATCH` returned `UNKNOWN` due to `RESTRICTED` → generate `REQUEST_ACCESS_OR_ESCALATE` step pointing to project/security role without exposing the restricted issue key.
   - `REQUIRES_INDEPENDENT_APPROVAL` unsatisfied → generate `OBTAIN_INDEPENDENT_APPROVAL` step listing eligible role holders where `accountId !== requesterAccountId`.
   - `CONFLUENCE_POLICY_CURRENT` drifted → generate `RESOLVE_POLICY_DRIFT` step pointing to Governance Admin to review updated Confluence page version.
2. **Topological Ordering & Cycle Break:** Order `RESOLVE_DEPENDENCY` steps by dependency depth (deepest leaf blockers first). If a cycle exists, emit a dedicated `BREAK_DEPENDENCY_CYCLE` prerequisite.
3. **Path Ranking:** Build up to 3 bounded candidate paths:
   - Path 1: **Direct Resolution** (resolve blockers → fresh simulation → independent approval → execute).
   - Path 2: **Alternative Safe Scope** (e.g., if an optional feature sub-task blocks, note decoupling as an advisory option — only if structurally valid and never bypassing mandatory security gates).
   - Path 3: **Controlled Time-Bound Exception** (ONLY if the failed policy explicitly permits `allowException: true` and has a designated `GOVERNANCE_ADMIN` exception approver).
4. **Deterministic Ranking Key:** Sort paths by `(satisfiesAllMandatory DESC, totalWeight ASC, stepCount ASC, pathId ASC)`.

## 8. State Transitions
Stateless pure computation (`SimulationResult → RemediationPlan`).

## 9. Failure Modes
- If no eligible independent reviewer exists in `role_assignments`, explicitly surface `NO_ELIGIBLE_REVIEWER_ASSIGNED` instructing an admin to assign a reviewer in Settings (never allow self-approval!).

## 10. Security Considerations
- Strictly respects `PermissionGuard` redaction: never reveals assignees or titles of restricted Jira issues.
- Creating a Jira remediation task requires explicit user action (`asUser()`) and `write:jira-work` authorization.

## 11. Performance Constraints
- Bounded to max 20 failed clauses and max 3 paths; executes in `< 5ms`.

## 12. Dependencies
- Pure domain module depending only on `src/shared/types` and `OrganizationalGraphEngine`.

## 13. Testing Requirements
- Unit tests verifying topological ordering (`SEC-42` before `REL-101` approval), restricted-node redaction in steps, and absence of illegal bypass suggestions.

## 14. Acceptance Criteria
- In the flagship demo, when `SEC-42` reopens, Remediation Planner deterministically outputs: (1) Resolve `SEC-42` (owner: Security Engineer), (2) Re-run Butterfly simulation & obtain fresh independent Security Lead approval, (3) Re-execute `REL-101` transition via Action Gateway.
