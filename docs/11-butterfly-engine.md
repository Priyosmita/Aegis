# 11 — Subsystem Specification: Butterfly — Counterfactual Simulation Engine

## 1. Purpose
Compute deterministic, zero-mutation counterfactual consequences of a proposed organizational action *before* it executes against live Jira/Confluence state.

## 2. Responsibilities
- Construct an **immutable hypothetical graph overlay** representing the world *after* a proposed action (`beforeState` vs `afterState`).
- Propagate direct and multi-hop indirect consequences across `BLOCKS`, `DEPENDS_ON`, `GOVERNS`, `AFFECTS`, and `AUTHORIZED_BY` edges.
- Identify violated commitments, approvals that would become invalidated, affected downstream releases/teams/owners, and missing/stale evidence.
- Compare multiple candidate scenarios side-by-side (P1) and support bulk-action overlays (P1).
- Never mutate live Jira, Confluence, or persistent Forge SQL graph tables.

## 3. Inputs & Outputs
- **Inputs:** `SimulationInput { snapshot: GraphSnapshot, activePolicies: PolicyVersion[], activeApprovals: ApprovalRecord[], proposedAction: ProposedAction }`
- **Outputs:** `SimulationResult`:
  - `simulationId`, `evidenceFingerprint`
  - `verdict: GovernanceVerdict` (`ALLOW` | `REVIEW` | `BLOCK`)
  - `directEffects: StateDelta[]`
  - `indirectEffects: PropagatedImpact[]` (each carrying an explainable `impactPath: string[]` of node IDs and edge types)
  - `violatedPolicies: PolicyEvaluationResult[]`
  - `invalidatedApprovals: InvalidatedApprovalImpact[]`
  - `affectedOwners: string[]` (redacted-safe `accountId`s)
  - `missingEvidence: EvidenceGap[]`
  - `cyclesEncountered: string[][]`
  - `riskScore: number` (0–100 deterministic weighted score, transparently explained — never an opaque ML score)

## 4. Domain Models
```typescript
export interface StateDelta {
  nodeId: string;
  externalKey: string;
  field: string;
  beforeValue: unknown;
  afterValue: unknown;
}

export interface PropagatedImpact {
  targetNodeId: string;
  targetExternalKey: string;
  hopDistance: number;
  impactKind: 'COMMITMENT_VIOLATED' | 'APPROVAL_INVALIDATED' | 'DOWNSTREAM_BLOCKED' | 'DEADLINE_SLIP';
  severity: FindingSeverity;
  impactPath: Array<{ fromId: string; edgeType: EdgeType; toId: string }>;
  explanation: string; // Grounded strictly in verified graph edges — never fabricated
}
```

## 5. Interface Contracts
```typescript
export interface ButterflyEngine {
  simulate(input: SimulationInput): SimulationResult;
  compareScenarios(
    baseSnapshot: GraphSnapshot,
    policies: PolicyVersion[],
    approvals: ApprovalRecord[],
    scenarios: ProposedAction[]
  ): ScenarioComparisonResult; // P1
}
```

## 6. Data Persistence
- Pure engine writes nothing; `ActionGateway` or `SimulationResolver` persists completed `SimulationResult` rows into Forge SQL `simulations` table for auditability and UI replay.

## 7. Algorithms
1. **Immutable Copy-on-Write Overlay:** Wrap `snapshot.nodes` in a `Map` overlay; apply the proposed action's deterministic state delta (e.g., `REL-101.statusName = 'Approved'`, `statusCategory = 'done'`) without mutating the input snapshot.
2. **Evidence Subgraph Extraction:** Traverse both incoming blockers/dependencies (`INCOMING`, depth ≤ 4) and outgoing downstream dependents (`OUTGOING`, depth ≤ 4) from `targetNodeId`.
3. **Policy Evaluation on Hypothetical State:** Invoke the 3-valued Policy Engine against `(beforeState, afterState, proposedAction, activePolicies)`.
4. **Approval Impact Scan:** Check whether any active `APPROVED` records reference `targetNodeId` or any node whose state changes in `afterState`; if so, emit `APPROVAL_INVALIDATED` impacts.
5. **Explainable Impact Path Construction:** For every failed policy or downstream affected node, attach the exact shortest BFS path (`fromId --edgeType--> toId`) from the proposed action's target node.
6. **Deterministic Risk Score Calculation:**
   `riskScore = min(100, mandatoryFails*45 + mandatoryUnknowns*35 + invalidatedApprovals*25 + highSeverityIndirect*15 + advisoryFails*10)`.
7. **Strict Anti-Fabrication Invariant:** Butterfly ONLY emits effects derivable from actual nodes, edges, policies, and approvals present in `snapshot`. Unobserved effects are never guessed; gaps are explicitly listed in `missingEvidence`.

## 8. State Transitions
Stateless pure computation (`Input → SimulationResult`).

## 9. Failure Modes
| Failure Mode | Handling |
| :--- | :--- |
| Target node missing from graph | Triggers live Jira fetch before simulation; if still 404, returns `BLOCK` with `MISSING_TARGET_EVIDENCE`. |
| Cycles in dependency graph | Handled by BFS visited set; cycle recorded in `cyclesEncountered`. |
| Restricted neighbor node | Treated as `RESTRICTED` with `UNKNOWN` evidence; path stops at redacted boundary without leaking internal details. |

## 10. Security Considerations
- Runs purely in memory over already permission-filtered/redacted graph views for interactive UI/Rovo callers.
- Cannot issue network requests or mutate Atlassian state (enforced by zero-I/O domain boundary).

## 11. Performance Constraints
- Pure execution `< 15ms` for 250 nodes and 25 policies.
- Scenario comparison capped at max 4 scenarios per invocation to stay well inside 25s UI resolver cap.

## 12. Dependencies
- Depends on `OrganizationalGraphEngine`, `PolicyEngine`, `CanonicalCrypto`.
- Consumed by Action Gateway, Simulation Lab UI, Issue Panel, and Rovo `aegis_simulate_action` tool.

## 13. Testing Requirements
- Determinism tests: running `simulate()` twice with shuffled input edge orders yields byte-identical `evidenceFingerprint`, `verdict`, and sorted `indirectEffects`.
- Immutability tests: `Object.freeze()` deep-frozen input snapshot never throws mutation errors.
- Multi-hop cross-project propagation tests (3-hop `SEC -> PAY -> REL`).

## 14. Acceptance Criteria
- Simulating `REL-101 -> Approved` when `SEC-42` is `Reopened` returns `verdict: 'BLOCK'`, exact path `REL-101 --DEPENDS_ON--> PAY-204 --BLOCKED_BY--> SEC-42`, and `zero` Jira mutations.
