# Flagship Action Gateway & Stale-Approval Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Agent as Rovo / Governed Agent
    actor Reviewer as Independent Reviewer (SecLead)
    participant GW as AEGIS Action Gateway
    participant BFLY as Butterfly + Policy Engine
    participant APPR as Approval Service
    participant RADAR as Integrity Radar
    participant JIRA as Jira Cloud REST v3
    participant LEDGER as Evidence Ledger

    Note over Agent,JIRA: Phase 1: Release Initially Eligible
    Agent->>GW: requestGovernedAction(TRANSITION REL-101 -> Approved)
    GW->>JIRA: Fresh fetch REL-101 + linked issues (asUser)
    JIRA-->>GW: SEC-42 = Done, QA-18 = Done, INFRA-09 = Done
    GW->>BFLY: Simulate transition & evaluate active policies
    BFLY-->>GW: Verdict = REVIEW (Independent approval required), evidenceFP = H1
    GW->>APPR: Create ActionRequest (actionFP = A1, evidenceFP = H1)
    GW->>LEDGER: Append ACTION_REQUESTED + SIMULATION_COMPLETED
    GW-->>Agent: Status = PENDING_APPROVAL (requestId, decisionId)

    Reviewer->>APPR: approve(requestId, rationale)
    APPR->>APPR: Verify reviewer != requester & role authorized
    APPR->>LEDGER: Append APPROVAL_GRANTED (bound to A1 + H1)
    APPR-->>Reviewer: Approval active (expiresAt = +24h)

    Note over RADAR,JIRA: Phase 2: Dependency Reopens Before Execution
    JIRA-->>RADAR: Event avi:jira:updated:issue (SEC-42: Done -> Reopened)
    RADAR->>RADAR: Update Graph + Reverse-index lookup -> finds REL-101 & Approval(A1)
    RADAR->>APPR: Mark Approval(A1) = STALE (reason: SEC-42 reopened)
    RADAR->>LEDGER: Append APPROVAL_INVALIDATED + FINDING_OPENED

    Note over Agent,JIRA: Phase 3: Rogue / Unaware Execution Attempt Blocked
    Agent->>GW: executeApprovedAction(requestId, idempotencyKey)
    GW->>JIRA: Synchronous Live Revalidation (asUser)
    JIRA-->>GW: SEC-42 = Reopened (evidenceFP = H2 != H1)
    GW->>BFLY: Re-simulate & re-evaluate policies
    BFLY-->>GW: Verdict = BLOCK (Policy SEC-001 FAILED, Approval STALE)
    GW->>LEDGER: Append EXECUTION_BLOCKED (H2 != H1)
    GW-->>Agent: BLOCKED + Impact Graph + Remediation Plan (Resolve SEC-42, re-approve)

    Note over Agent,JIRA: Phase 4: Genuine Remediation & Verified Execution
    JIRA-->>RADAR: SEC-42 resolved -> Done (evidenceFP = H3)
    Agent->>GW: Fresh request -> Simulate (REVIEW) -> Reviewer approves (A1 + H3)
    Agent->>GW: executeApprovedAction(newRequestId)
    GW->>JIRA: Revalidate H3 == H3 -> POST /issue/REL-101/transitions
    JIRA-->>GW: 204 No Content
    GW->>JIRA: Verify live status of REL-101 == Approved
    GW->>APPR: Mark Approval = CONSUMED
    GW->>LEDGER: Append EXECUTION_VERIFIED (complete tamper-evident chain)
    GW-->>Agent: EXECUTED & VERIFIED (ledgerEntryHash)
```
