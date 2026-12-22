// Forge Resolver & Trigger Entrypoint for AEGIS.
// Binds all docs/20-api-contracts.md resolvers with Zod validation and ApiResponse<T> envelopes.

import Resolver from '@forge/resolver';
import { z } from 'zod';
import { ForgeConfluenceGateway } from './adapters/confluence';
import { ForgeJiraGateway } from './adapters/jira';
import { ForgeKvsRepository } from './adapters/storage-kvs/forge-kvs-repo';
import { AegisGovernanceService, AegisServiceError, type CallerContext } from './application/governance-service';
import type { AegisErrorCode, ApiResponse, StatusCategory } from './shared/types';

const resolver = new Resolver();
const repo = new ForgeKvsRepository();

function makeContext(req: { context?: Record<string, unknown> }): CallerContext {
  const ctx = (req.context ?? {}) as {
    cloudId?: string;
    accountId?: string;
    moduleKey?: string;
    extension?: { issue?: { key?: string } };
  };
  return {
    cloudId: ctx.cloudId ?? 'default-cloud',
    accountId: ctx.accountId ?? 'anonymous',
    moduleKey: (ctx.moduleKey as CallerContext['moduleKey']) ?? 'aegis-global-page',
    issueKey: ctx.extension?.issue?.key,
  };
}

function makeService(cloudId: string) {
  return new AegisGovernanceService(repo, new ForgeJiraGateway(cloudId), new ForgeConfluenceGateway());
}

async function wrap<T>(fn: () => Promise<T>): Promise<ApiResponse<T>> {
  const correlationId = `corr-${Date.now().toString(36)}`;
  const serverTimeIso = new Date().toISOString();
  try {
    const data = await fn();
    return { ok: true, data, correlationId, serverTimeIso };
  } catch (err) {
    if (err instanceof AegisServiceError) {
      return {
        ok: false,
        error: { code: err.code as AegisErrorCode, message: err.message, retryable: err.retryable },
        correlationId,
        serverTimeIso,
      };
    }
    if (err instanceof z.ZodError) {
      return {
        ok: false,
        error: { code: 'VALIDATION_ERROR', message: err.message, retryable: false },
        correlationId,
        serverTimeIso,
      };
    }
    return {
      ok: false,
      error: {
        code: 'STORAGE_ERROR',
        message: err instanceof Error ? err.message : 'Unexpected backend error',
        retryable: true,
      },
      correlationId,
      serverTimeIso,
    };
  }
}

resolver.define('getWorkspaceSnapshot', (req) =>
  wrap(() => {
    const schema = z.object({ rootKey: z.string().default('') });
    const parsed = schema.parse(req.payload ?? {});
    const caller = makeContext(req);
    return makeService(caller.cloudId).getWorkspaceSnapshot(caller, parsed.rootKey);
  })
);

resolver.define('getBootstrapContext', (req) =>
  wrap(() => {
    const caller = makeContext(req);
    return makeService(caller.cloudId).getBootstrapContext(caller);
  })
);

resolver.define('getOverviewMetrics', (req) =>
  wrap(() => {
    const caller = makeContext(req);
    return makeService(caller.cloudId).getOverviewMetrics(caller);
  })
);

resolver.define('syncJiraProjects', (req) =>
  wrap(() => {
    const schema = z.object({ projectKeys: z.array(z.string()).default([]) });
    const parsed = schema.parse(req.payload ?? {});
    const caller = makeContext(req);
    return makeService(caller.cloudId).syncJiraProjects(caller, parsed.projectKeys);
  })
);

resolver.define('getGraphSubgraph', (req) =>
  wrap(() => {
    const schema = z.object({
      rootKey: z.string().default(''),
      direction: z.enum(['BOTH', 'INCOMING', 'OUTGOING']).default('BOTH'),
      maxDepth: z.number().int().min(1).max(6).default(4),
    });
    const parsed = schema.parse(req.payload ?? {});
    const caller = makeContext(req);
    return makeService(caller.cloudId).getGraphSubgraph(caller, parsed.rootKey, parsed.direction, parsed.maxDepth);
  })
);

resolver.define('runButterflySimulation', (req) =>
  wrap(() => {
    const schema = z.object({
      targetExternalKey: z.string().min(1),
      actionType: z.enum([
        'JIRA_TRANSITION_ISSUE',
        'JIRA_APPROVE_RELEASE',
        'JIRA_CLOSE_INCIDENT',
        'JIRA_UPDATE_DUE_DATE',
        'JIRA_CREATE_REMEDIATION_TASK',
      ]),
      parameters: z.object({ transitionName: z.string().min(1) }),
    });
    const parsed = schema.parse(req.payload ?? {});
    const caller = makeContext(req);
    return makeService(caller.cloudId).runSimulation(
      caller,
      parsed.targetExternalKey,
      parsed.actionType,
      parsed.parameters.transitionName
    );
  })
);

resolver.define('listPolicies', (req) =>
  wrap(() => {
    const caller = makeContext(req);
    return makeService(caller.cloudId).listPolicies(caller);
  })
);

resolver.define('savePolicyDraft', (req) =>
  wrap(() => {
    const schema = z.object({
      slug: z.string().min(2),
      name: z.string().min(2),
      description: z.string().min(2),
      enforcement: z.enum(['MANDATORY', 'ADVISORY']),
      onFailure: z.enum(['BLOCK', 'REVIEW']),
      onUnknown: z.enum(['BLOCK', 'REVIEW']),
      projectKey: z.string().default(''),
      targetStatus: z.string().default(''),
      linkedProjectKey: z.string().default(''),
      requireSoD: z.boolean().default(false),
    });
    const parsed = schema.parse(req.payload ?? {});
    const caller = makeContext(req);
    return makeService(caller.cloudId).savePolicyDraft(caller, parsed);
  })
);

resolver.define('publishPolicyVersion', (req) =>
  wrap(() => {
    const schema = z.object({ policyId: z.string().min(1), rationale: z.string().optional() });
    const parsed = schema.parse(req.payload ?? {});
    const caller = makeContext(req);
    return makeService(caller.cloudId).publishPolicyVersion(caller, parsed.policyId, parsed.rationale);
  })
);

resolver.define('linkConfluencePolicy', (req) =>
  wrap(() => {
    const schema = z.object({ policyId: z.string().min(1), confluencePageId: z.string().min(1) });
    const parsed = schema.parse(req.payload ?? {});
    const caller = makeContext(req);
    return makeService(caller.cloudId).linkConfluencePolicy(caller, parsed.policyId, parsed.confluencePageId);
  })
);

resolver.define('requestGovernedAction', (req) =>
  wrap(() => {
    const schema = z.object({
      targetExternalKey: z.string().min(1),
      actionType: z.enum([
        'JIRA_TRANSITION_ISSUE',
        'JIRA_APPROVE_RELEASE',
        'JIRA_CLOSE_INCIDENT',
        'JIRA_UPDATE_DUE_DATE',
        'JIRA_CREATE_REMEDIATION_TASK',
      ]),
      transitionName: z.string().min(1),
      rationale: z.string().default(''),
      actorType: z.enum(['HUMAN', 'ROVO_AGENT', 'MCP_AGENT', 'AUTOMATION', 'SYSTEM']).optional(),
      agentId: z.string().optional(),
    });
    const parsed = schema.parse(req.payload ?? {});
    const caller = makeContext(req);
    return makeService(caller.cloudId).requestGovernedAction(caller, parsed);
  })
);

resolver.define('executeApprovedAction', (req) =>
  wrap(() => {
    const schema = z.object({
      actionRequestId: z.string().min(1),
      idempotencyKey: z.string().min(1),
      actorType: z.enum(['HUMAN', 'ROVO_AGENT', 'MCP_AGENT', 'AUTOMATION', 'SYSTEM']).optional(),
      agentId: z.string().optional(),
    });
    const parsed = schema.parse(req.payload ?? {});
    const caller = makeContext(req);
    return makeService(caller.cloudId).executeApprovedAction(
      caller,
      parsed.actionRequestId,
      parsed.idempotencyKey,
      parsed.actorType,
      parsed.agentId
    );
  })
);

resolver.define('listApprovals', (req) =>
  wrap(() => {
    const caller = makeContext(req);
    return makeService(caller.cloudId).listApprovals(caller);
  })
);

resolver.define('decideApproval', (req) =>
  wrap(() => {
    const schema = z.object({
      approvalId: z.string().min(1),
      decision: z.enum(['APPROVED', 'REJECTED']),
      rationale: z.string().default(''),
    });
    const parsed = schema.parse(req.payload ?? {});
    const caller = makeContext(req);
    return makeService(caller.cloudId).decideApproval(caller, parsed.approvalId, parsed.decision, parsed.rationale);
  })
);

resolver.define('listIntegrityFindings', (req) =>
  wrap(() => {
    const caller = makeContext(req);
    return makeService(caller.cloudId).listFindings(caller);
  })
);

resolver.define('runRadarScanNow', (req) =>
  wrap(() => {
    const caller = makeContext(req);
    return makeService(caller.cloudId).runRadarScanNow(caller);
  })
);

resolver.define('acknowledgeFinding', (req) =>
  wrap(async () => {
    const schema = z.object({ findingId: z.string().min(1) });
    const parsed = schema.parse(req.payload ?? {});
    const caller = makeContext(req);
    await makeService(caller.cloudId).acknowledgeFinding(caller, parsed.findingId);
    return { ok: true };
  })
);

resolver.define('queryEvidenceLedger', (req) =>
  wrap(() => {
    const caller = makeContext(req);
    return makeService(caller.cloudId).queryLedger(caller);
  })
);

resolver.define('verifyLedgerChain', (req) =>
  wrap(() => {
    const caller = makeContext(req);
    return makeService(caller.cloudId).verifyLedger(caller);
  })
);

resolver.define('listAgentActivity', (req) =>
  wrap(() => {
    const caller = makeContext(req);
    return makeService(caller.cloudId).listAgentActivity(caller);
  })
);

resolver.define('toggleAgentStatus', (req) =>
  wrap(() => {
    const schema = z.object({ agentId: z.string().min(1) });
    const parsed = schema.parse(req.payload ?? {});
    const caller = makeContext(req);
    return makeService(caller.cloudId).toggleAgentStatus(caller, parsed.agentId);
  })
);

resolver.define('listRoleAssignments', (req) =>
  wrap(() => {
    const caller = makeContext(req);
    return makeService(caller.cloudId).listRoleAssignments(caller);
  })
);

resolver.define('upsertRoleAssignment', (req) =>
  wrap(() => {
    const schema = z.object({
      accountId: z.string().min(1),
      displayName: z.string().default(''),
      role: z.enum(['GOVERNANCE_ADMIN', 'SECURITY_REVIEWER', 'QA_APPROVER', 'RELEASE_APPROVER', 'AUDITOR']),
      projectScope: z.array(z.string()).default(['*']),
    });
    const parsed = schema.parse(req.payload ?? {});
    const caller = makeContext(req);
    return makeService(caller.cloudId).upsertRoleAssignment(caller, parsed);
  })
);

resolver.define('getCoverageMap', (req) =>
  wrap(() => {
    const caller = makeContext(req);
    return makeService(caller.cloudId).getCoverageMap(caller);
  })
);

resolver.define('seedDemoOrganization', (req) =>
  wrap(() => {
    const caller = makeContext(req);
    return makeService(caller.cloudId).seedDemoOrganization(caller);
  })
);

resolver.define('revokeApproval', (req) =>
  wrap(() => {
    const schema = z.object({ approvalId: z.string().min(1), reason: z.string().default('') });
    const parsed = schema.parse(req.payload ?? {});
    const caller = makeContext(req);
    return makeService(caller.cloudId).revokeApproval(caller, parsed.approvalId, parsed.reason);
  })
);

resolver.define('exportEvidenceLedger', (req) =>
  wrap(() => {
    const schema = z.object({ format: z.enum(['JSON', 'CSV']).default('JSON') });
    const parsed = schema.parse(req.payload ?? {});
    const caller = makeContext(req);
    return makeService(caller.cloudId).exportEvidenceLedger(caller, parsed.format);
  })
);

resolver.define('compareButterflyScenarios', (req) =>
  wrap(() => {
    const schema = z.object({
      scenarios: z
        .array(
          z.object({
            targetExternalKey: z.string().min(1),
            actionType: z.enum([
              'JIRA_TRANSITION_ISSUE',
              'JIRA_APPROVE_RELEASE',
              'JIRA_CLOSE_INCIDENT',
              'JIRA_UPDATE_DUE_DATE',
              'JIRA_CREATE_REMEDIATION_TASK',
            ]),
            targetTransitionName: z.string().min(1),
          })
        )
        .min(1)
        .max(4),
    });
    const parsed = schema.parse(req.payload ?? {});
    const caller = makeContext(req);
    return makeService(caller.cloudId).compareScenarios(caller, parsed.scenarios);
  })
);

resolver.define('detectPolicyConflicts', (req) =>
  wrap(() => {
    const caller = makeContext(req);
    return makeService(caller.cloudId).detectConflicts(caller);
  })
);

resolver.define('runAgentHarnessTool', (req) =>
  wrap(() => {
    const schema = z.object({
      toolName: z.string().min(1),
      agentId: z.string().min(1),
      args: z.record(z.string(), z.unknown()).optional(),
    });
    const parsed = schema.parse(req.payload ?? {});
    const caller = makeContext(req);
    return makeService(caller.cloudId).runAgentHarnessTool(caller, parsed.toolName, parsed.agentId, parsed.args);
  })
);

export const handler = resolver.getDefinitions();

export async function onJiraEvent(event: {
  cloudId?: string;
  eventId?: string;
  issue?: {
    key?: string;
    fields?: { status?: { name?: string; statusCategory?: { key?: string } } };
  };
}) {
  const cloudId = event.cloudId ?? 'default-cloud';
  const issueKey = event.issue?.key;
  const statusName = event.issue?.fields?.status?.name;
  const catRaw = event.issue?.fields?.status?.statusCategory?.key;
  if (!issueKey || !statusName) return { ok: true, skipped: true };
  const cat: StatusCategory = catRaw === 'done' ? 'done' : catRaw === 'indeterminate' ? 'indeterminate' : 'new';
  const eventId = event.eventId ?? `evt-${issueKey}-${Date.now()}`;
  return makeService(cloudId).handleJiraStatusChange(cloudId, eventId, issueKey, statusName, cat);
}

export async function onScheduledRadar(event: { cloudId?: string }) {
  const cloudId = event.cloudId ?? 'default-cloud';
  return makeService(cloudId).runRadarScanNow({
    cloudId,
    accountId: 'system-radar',
    displayName: 'Scheduled Integrity Radar',
  });
}

// Native Forge Rovo Agent Action Handlers (rovo:agent -> action modules in manifest.yml)
export async function onRovoInspectGraph(payload: { issueKey?: string; context?: { cloudId?: string; accountId?: string } }) {
  const cloudId = payload.context?.cloudId ?? 'default-cloud';
  const caller: CallerContext = { cloudId, accountId: payload.context?.accountId ?? 'rovo-agent' };
  return makeService(cloudId).runAgentHarnessTool(caller, 'aegis-inspect-graph', 'aegis-guardian', {
    targetExternalKey: payload.issueKey ?? '',
  });
}

export async function onRovoSimulateAction(payload: { issueKey?: string; transitionName?: string; context?: { cloudId?: string; accountId?: string } }) {
  const cloudId = payload.context?.cloudId ?? 'default-cloud';
  const caller: CallerContext = { cloudId, accountId: payload.context?.accountId ?? 'rovo-agent' };
  return makeService(cloudId).runAgentHarnessTool(caller, 'aegis-simulate-action', 'aegis-guardian', {
    targetExternalKey: payload.issueKey ?? '',
    transitionName: payload.transitionName ?? 'Approved',
  });
}

export async function onRovoRequestAction(payload: { issueKey?: string; transitionName?: string; context?: { cloudId?: string; accountId?: string } }) {
  const cloudId = payload.context?.cloudId ?? 'default-cloud';
  const caller: CallerContext = { cloudId, accountId: payload.context?.accountId ?? 'rovo-agent' };
  return makeService(cloudId).runAgentHarnessTool(caller, 'aegis-request-governed-action', 'aegis-guardian', {
    targetExternalKey: payload.issueKey ?? '',
    transitionName: payload.transitionName ?? 'Approved',
  });
}

export async function onRovoExecuteAction(payload: { issueKey?: string; context?: { cloudId?: string; accountId?: string } }) {
  const cloudId = payload.context?.cloudId ?? 'default-cloud';
  const caller: CallerContext = { cloudId, accountId: payload.context?.accountId ?? 'rovo-agent' };
  return makeService(cloudId).runAgentHarnessTool(caller, 'aegis-execute-approved-action', 'aegis-guardian', {
    targetExternalKey: payload.issueKey ?? '',
  });
}
