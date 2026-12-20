// Port interfaces decoupling pure governance services from Forge KVS/SQL and Jira REST APIs.
// Zero @forge/* imports.

import type {
  ActionRequest,
  AgentProfile,
  GovernanceRoleAssignment,
  GraphEdge,
  GraphNode,
  IntegrityFinding,
  LedgerEntry,
  Policy,
  ProjectCoverage,
  StatusCategory,
} from '../../shared/types';

export interface AegisStoreState {
  cloudId: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  policies: Policy[];
  actionRequests: ActionRequest[];
  findings: IntegrityFinding[];
  ledger: LedgerEntry[];
  agents: AgentProfile[];
  roleAssignments: GovernanceRoleAssignment[];
  coverage: ProjectCoverage[];
  lastSyncedAt: string;
  demoMode: boolean;
}

export interface AegisRepository {
  loadState(cloudId: string): Promise<AegisStoreState>;
  saveState(cloudId: string, state: AegisStoreState): Promise<void>;
  acquireLease(key: string, ttlSeconds: number): Promise<boolean>;
  releaseLease(key: string): Promise<void>;
  hasSeenEvent(eventId: string): Promise<boolean>;
  markEventSeen(eventId: string, ttlSeconds?: number): Promise<void>;
  checkIdempotency(key: string): Promise<string | null>;
  saveIdempotency(key: string, resultJson: string): Promise<void>;
  checkRateLimit(actorKey: string, limitPerMinute: number): Promise<boolean>;
}

export interface JiraTransitionResult {
  ok: boolean;
  transitionId?: string;
  statusName?: string;
  statusCategory?: StatusCategory;
  error?: string;
}

export interface JiraGateway {
  fetchIssueStatus(
    issueKey: string,
    asSystem?: boolean
  ): Promise<{ statusName: string; statusCategory: StatusCategory; updatedAt: string; version?: string } | null>;
  searchProjectIssues(
    projectKeys: string[],
    asSystem?: boolean
  ): Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }>;
  transitionIssue(issueKey: string, targetTransitionName: string): Promise<JiraTransitionResult>;
}
