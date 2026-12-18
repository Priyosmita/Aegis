# 12 — Subsystem Specification: Policy Engine & Policy Studio

## 1. Purpose
Provide a deterministic, versioned policy-as-code engine using **Kleene Strong Three-Valued Logic** (`TRUE`, `FALSE`, `UNKNOWN`) that evaluates organizational commitments safely, detects policy conflicts, and links executable constraints to Confluence policy sources.

## 2. Responsibilities
- Validate policy ASTs strictly via Zod (no arbitrary code execution).
- Match applicable `PUBLISHED` policies by scope (project, issue type, action type, target status, labels).
- Evaluate predicates with exact Kleene 3-valued truth tables and produce structured per-clause explanations.
- Enforce fail-closed handling for `UNKNOWN` evidence (missing, stale, or restricted).
- Support policy versioning, templates, no-code Policy Studio editing, static conflict detection (P1), and Rovo-extracted `DRAFT` policies (P1).

## 3. Inputs & Outputs
- **Inputs:** `PolicyEvalInput { policies: PolicyVersion[], context: EvalContext (beforeState, afterState, proposedAction, existingApprovals, callerRoles, nowIso) }`
- **Outputs:** `PolicyBundleEvaluation { overallVerdict: GovernanceVerdict, policyResults: PolicyEvaluationResult[], requiredApproverRoles: string[], requireIndependentApproval: boolean, unknownReasons: EvidenceGap[], policyBundleFingerprint: string }`

## 4. Domain Models — Typed Policy AST

```typescript
export type PolicyExpr =
  | { op: 'AND'; children: PolicyExpr[] }
  | { op: 'OR'; children: PolicyExpr[] }
  | { op: 'NOT'; child: PolicyExpr }
  | { op: 'FIELD_EQUALS'; target: 'SELF'; field: string; value: string | number | boolean }
  | { op: 'FIELD_IN'; target: 'SELF'; field: string; values: Array<string | number> }
  | { op: 'HAS_LABEL'; target: 'SELF'; label: string }
  | { op: 'ALL_LINKED_MATCH'; edgeTypes: EdgeType[]; direction: 'OUTGOING' | 'INCOMING'; filterProjectKeys?: string[]; filterIssueTypes?: string[]; maxDepth?: number; predicate: LinkedNodePredicate }
  | { op: 'MIN_LINKED_COUNT'; edgeTypes: EdgeType[]; direction: 'OUTGOING' | 'INCOMING'; filterProjectKeys?: string[]; minCount: number; predicate?: LinkedNodePredicate }
  | { op: 'REQUIRES_INDEPENDENT_APPROVAL'; roles: string[]; minApprovers: number }
  | { op: 'CONFLUENCE_POLICY_CURRENT'; pageId: string; expectedVersion: number }
  | { op: 'EVIDENCE_FRESH_WITHIN'; maxAgeMinutes: number };

export interface LinkedNodePredicate {
  statusCategoryIn?: Array<'new' | 'indeterminate' | 'done'>;
  statusNameIn?: string[];
  requiredLabels?: string[];
}
```

### Kleene Strong 3-Valued Truth Tables
| `A` | `B` | `A AND B` | `A OR B` | `NOT A` |
| :---: | :---: | :---: | :---: | :---: |
| `TRUE` | `TRUE` | `TRUE` | `TRUE` | `FALSE` |
| `TRUE` | `FALSE` | `FALSE` | `TRUE` | `FALSE` |
| `TRUE` | `UNKNOWN` | `UNKNOWN` | `TRUE` | `FALSE` |
| `FALSE` | `FALSE` | `FALSE` | `FALSE` | `TRUE` |
| `FALSE` | `UNKNOWN` | `FALSE` | `UNKNOWN` | `TRUE` |
| `UNKNOWN` | `UNKNOWN` | `UNKNOWN` | `UNKNOWN` | `UNKNOWN` |

## 5. Interface Contracts
```typescript
export interface PolicyEngine {
  evaluateBundle(input: PolicyEvalInput): PolicyBundleEvaluation;
  validateAst(ast: unknown): ValidationResult<PolicyExpr>;
  detectConflicts(policies: PolicyVersion[]): PolicyConflict[]; // P1
}
```

## 6. Data Persistence
- Stored in Forge SQL `policies` and `policy_versions` ([09-data-architecture.md](./09-data-architecture.md)).
- `policy_versions` rows are immutable once `PUBLISHED`; editing a policy creates `version + 1` in `DRAFT` and supersedes the previous version upon publication.

## 7. Algorithms
1. **Scope Filtering:** Select `PUBLISHED` policies whose `scope` matches `(projectKey, issueType, actionType, targetStatus)`.
2. **Recursive 3-Valued AST Evaluation:**
   - For `ALL_LINKED_MATCH`: traverse bounded linked nodes; if any matching node is `RESTRICTED`, `MISSING`, or `STALE` (beyond policy freshness window), mark `hasUnknown = true`. If any visible matching node fails `predicate`, immediately record `FALSE` (since `FALSE` dominates `UNKNOWN` in Kleene `AND`). If all visible nodes pass and `hasUnknown === true`, return `UNKNOWN`.
   - For `REQUIRES_INDEPENDENT_APPROVAL`: returns `TRUE` only if valid, non-stale, non-expired `APPROVED` records exist from distinct `approverAccountId !== requesterAccountId` holding required roles; otherwise returns `FALSE` with `failureKind: 'APPROVAL_REQUIRED'` (mapping to `REVIEW` if all other hard prerequisites passed, or `BLOCK` if hard prerequisites failed!).
3. **Verdict Aggregation:**
   - Any `MANDATORY` policy with result `FALSE` and `onFailure === 'BLOCK'` → overall `BLOCK`.
   - Any `MANDATORY` policy with result `UNKNOWN` and `onUnknown === 'BLOCK'` → overall `BLOCK` (fail-closed!).
   - Otherwise, if any `MANDATORY` policy requires approval or has `onFailure/onUnknown === 'REVIEW'` → overall `REVIEW`.
   - Otherwise → `ALLOW` (with any `ADVISORY` warnings attached).
4. **Conflict Detection (P1):** Compare overlapping scopes of `PUBLISHED` policies for contradictory predicates (e.g., `FIELD_EQUALS` on disjoint values, incompatible approval role requirements, or `CONFLUENCE_POLICY_CURRENT` version mismatches).

## 8. State Transitions
See [diagrams/approval-state-machine.md](./diagrams/approval-state-machine.md) (`DRAFT → IN_REVIEW → PUBLISHED → SUPERSEDED | ARCHIVED`).

## 9. Failure Modes
- Malformed AST rejected at write time by Zod and at eval time fails closed (`BLOCK: INVALID_POLICY_AST`).
- Rovo-drafted policy from Confluence cannot bypass `DRAFT` state — publication requires a human with `GOVERNANCE_ADMIN` role.

## 10. Security Considerations
- **Zero Code Execution:** Declarative AST only — eliminates arbitrary script injection.
- **Anti-Tampering:** Every policy version hashes its canonical AST + scope (`policy_hash`) and logs creation/publication to the Evidence Ledger.
- **Prompt Injection Defense:** Confluence pages are never auto-compiled into active policies; Rovo extraction produces an untrusted `DRAFT` diff requiring manual admin review.

## 11. Performance Constraints
- Evaluates 50 policies over a 250-node subgraph in `< 10ms`; AST depth capped at `8` levels, `children.length <= 20`.

## 12. Dependencies
- Depends on `OrganizationalGraphEngine`, `CanonicalCrypto`, `Zod`.
- Consumed by Butterfly Engine, Action Gateway, Integrity Radar, Policy Studio UI, Rovo `aegis_evaluate_policy`.

## 13. Testing Requirements
- Exhaustive Kleene truth-table unit tests.
- Property-based tests (`fast-check`): verify `UNKNOWN` evidence NEVER produces `ALLOW` for any `MANDATORY` policy.
- Template tests for all 5 flagship fintech policies (Security Gate, QA Gate, Separation of Duties, Incident Closure Gate, Policy Freshness Gate).

## 14. Acceptance Criteria
- Correctly evaluates `TRUE`, `FALSE`, and `UNKNOWN` across all operators.
- Ships with 5 pre-built enterprise templates editable in Policy Studio no-code UI.
- Blocks promotion of Rovo drafts without explicit `GOVERNANCE_ADMIN` publication.
