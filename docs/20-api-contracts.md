# 20 — Shared API & Resolver Contracts

> **Authoritative Role:** Contract boundary agreed jointly by Dev 1 and Dev 2 before parallel implementation begins. All payloads live in `src/shared/schemas/` as Zod schemas and compile into shared TypeScript types.

## 1. Universal Envelope & Error Contract

Every Forge resolver (`@forge/bridge` `invoke(name, payload)`) and Rovo action returns a deterministic envelope:

```typescript
export type AegisErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN_ROLE'
  | 'SOD_VIOLATION'
  | 'STALE_APPROVAL'
  | 'STALE_BEFORE_APPROVAL'
  | 'APPROVAL_EXPIRED'
  | 'POLICY_BLOCKED'
  | 'CONCURRENT_EXECUTION_IN_PROGRESS'
  | 'RATE_LIMIT_EXCEEDED'
  | 'AGENT_PAUSED'
  | 'JIRA_API_ERROR'
  | 'CONFLUENCE_API_ERROR'
  | 'STORAGE_ERROR'
  | 'NOT_FOUND';

export type ApiResponse<T> =
  | { ok: true; data: T; correlationId: string; serverTimeIso: string }
  | {
      ok: false;
      error: {
        code: AegisErrorCode;
        message: string;
        details?: Record<string, unknown>;
        retryable: boolean;
      };
      correlationId: string;
      serverTimeIso: string;
    };
```

> **Trust Boundary Invariant:** No resolver request schema accepts `accountId`, `cloudId`, `isAdmin`, or `evidenceOverride`. Identity and tenant context are always derived server-side from Forge `req.context`.

## 2. Custom UI Resolver Catalog (`src/adapters/resolvers/`)

| Resolver Name | Input Schema (Zod) | Output Data | Owner | Priority |
| :--- | :--- | :--- | :---: | :---: |
| `getBootstrapContext` | `{}` | `{ callerAccountId, callerRoles, moduleKey, issueKey?, governedProjects, coverageSummary, demoMode }` | Dev 2 / Dev 1 | P0 |
| `getOverviewMetrics` | `{ projectKey? }` | `{ openFindingsBySeverity, pendingApprovals, staleApprovals, recentDecisions, governedNodeCount, ledgerChainValid }` | Dev 2 | P0 |
| `syncJiraProjects` | `{ projectKeys: string[], fullSync?: boolean }` | `{ syncedNodes, syncedEdges, durationMs, findingsOpened }` | Dev 2 | P0 |
| `getIssueGovernancePanel` | `{ issueKey: string }` | `{ node, applicablePolicies, activeApprovals, openFindings, availableTransitions, lastSimulation? }` | Dev 1 & Dev 2 | P0 |
| `getGraphSubgraph` | `{ rootKey: string, direction, maxDepth: 1..6, edgeTypes? }` | `SubgraphView` (permission-redacted) | Dev 1 | P0 |
| `runButterflySimulation` | `{ targetExternalKey, actionType, parameters, refreshLive?: boolean }` | `{ simulation: SimulationResult, remediationPlan: RemediationPlan }` | Dev 1 | P0 |
| `compareButterflyScenarios` | `{ scenarios: ProposedAction[] (2..4) }` | `ScenarioComparisonResult` | Dev 1 | P1 |
| `listPolicies` | `{ lifecycleStatus?, projectKey? }` | `Policy[]` | Dev 1 | P0 |
| `savePolicyDraft` | `PolicyDraftInput` | `{ policy, version, validationWarnings, conflicts? }` | Dev 1 | P0 |
| `publishPolicyVersion` | `{ policyId, version, rationale }` | `{ policy, ledgerEntryHash }` | Dev 1 | P0 |
| `requestGovernedAction` | `RequestActionInput` | `RequestActionOutput` | Dev 1 | P0 |
| `executeApprovedAction` | `{ actionRequestId, idempotencyKey }` | `ExecuteActionOutput` | Dev 1 | P0 |
| `listApprovals` | `{ status?, role?, targetExternalKey?, limit?, cursor? }` | `Paginated<ApprovalQueueItem>` | Dev 1 | P0 |
| `decideApproval` | `{ approvalId, decision: 'APPROVED'|'REJECTED', rationale }` | `ApprovalDecisionResult` | Dev 1 | P0 |
| `revokeApproval` | `{ approvalId, reason }` | `ApprovalDecisionResult` | Dev 1 | P0 |
| `listIntegrityFindings` | `{ status?, severity?, projectKey?, limit?, cursor? }` | `Paginated<IntegrityFinding>` | Dev 1 | P0 |
| `runRadarScanNow` | `{ projectKeys? }` | `RadarSweepResult` | Dev 1 | P0 |
| `acknowledgeFinding` | `{ findingId, note? }` | `{ finding }` | Dev 1 | P0 |
| `queryEvidenceLedger` | `LedgerQueryFilter` | `Paginated<LedgerEntry>` | Dev 1 | P0 |
| `verifyLedgerChain` | `{}` | `ChainVerificationResult` | Dev 1 | P0 |
| `exportEvidenceLedger` | `{ filter, format: 'JSON'|'CSV' }` | `{ filename, mimeType, content, chainIntegritySummary }` | Dev 1 | P1 |
| `listAgentActivity` | `{ agentId?, limit? }` | `{ agents: AgentProfile[], recentActions: ActionRequest[] }` | Dev 1 | P0/P1 |
| `toggleAgentStatus` | `{ agentId, status: 'ACTIVE'|'PAUSED' }` | `{ agent: AgentProfile }` | Dev 1 | P1 |
| `runAgentHarnessTool` | `{ toolName, agentId, args }` | Tool result envelope (invokes exact same handler as `rovo:mcp`) | Dev 1 | P0 |
| `listRoleAssignments` / `upsertRoleAssignment` | `{ accountId, role, projectScope }` | `{ assignment }` | Dev 1 | P0 |
| `getCoverageMap` | `{}` | `{ projects: ProjectCoverage[], capabilities: CapabilityTierSummary[] }` | Dev 2 | P1 |
| `seedDemoOrganization` | `{ confirmSynthetic: true, resetExisting?: boolean }` | `{ createdIssues, createdLinks, seededPolicies, summary }` | Dev 2 | P0 |
| `linkConfluencePolicy` | `{ policyId, confluencePageId }` | `{ policy, pageVersion, driftDetected }` | Dev 2 | P1 |

## 3. Contract Verification Rule
Every resolver and Rovo action MUST have a contract test in `tests/contract/` validating both valid inputs and malformed/adversarial inputs against its Zod schema before PR merge.
