# Core Lifecycle State Machines

## 1. Approval & Action Request Lifecycle

```mermaid
stateDiagram-v2
    [*] --> EVALUATING : Action Requested
    EVALUATING --> BLOCKED : Mandatory policy FALSE or fail-closed UNKNOWN
    EVALUATING --> APPROVED : Verdict ALLOW (auto-cleared low risk)
    EVALUATING --> PENDING_APPROVAL : Verdict REVIEW (approval required)

    PENDING_APPROVAL --> APPROVED : All required stages approved (SoD verified)
    PENDING_APPROVAL --> REJECTED : Reviewer rejects with rationale
    PENDING_APPROVAL --> STALE : Dependency or policy changed before sign-off
    PENDING_APPROVAL --> EXPIRED : TTL elapsed
    PENDING_APPROVAL --> REVOKED : Requester or admin cancels

    APPROVED --> EXECUTING : Execution requested + live evidenceFP matches
    APPROVED --> STALE : Integrity Radar detects drift OR live evidenceFP mismatch
    APPROVED --> EXPIRED : TTL elapsed before execution
    APPROVED --> REVOKED : Reviewer or admin revokes

    EXECUTING --> CONSUMED : Jira mutation succeeded & outcome verified
    EXECUTING --> FAILED : Jira API error or post-check mismatch

    BLOCKED --> [*]
    REJECTED --> [*]
    STALE --> [*]
    EXPIRED --> [*]
    REVOKED --> [*]
    CONSUMED --> [*]
    FAILED --> [*]
```

## 2. Policy Version Lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Created in Policy Studio OR Rovo Confluence Draft
    DRAFT --> IN_REVIEW : Validated (Zod AST + Conflict Check) & submitted
    IN_REVIEW --> DRAFT : Reviewer requests changes
    IN_REVIEW --> PUBLISHED : Governance Admin approves & publishes
    PUBLISHED --> SUPERSEDED : Newer version published for same policyId
    PUBLISHED --> ARCHIVED : Explicitly retired by Governance Admin
    SUPERSEDED --> [*]
    ARCHIVED --> [*]
```

## 3. Integrity Radar Finding Lifecycle

```mermaid
stateDiagram-v2
    [*] --> OPEN : Drift or violation detected (deduplicated key)
    OPEN --> ACKNOWLEDGED : Owner acknowledges risk
    OPEN --> RESOLVED : Re-evaluation confirms violation cleared
    ACKNOWLEDGED --> RESOLVED : Re-evaluation confirms violation cleared
    ACKNOWLEDGED --> WAIVED : Time-bound exception approved
    WAIVED --> OPEN : Exception expired while violation persists
    RESOLVED --> OPEN : Regression detected on later event
```
