import React, { useEffect, useState } from 'react';
import { Bot, PauseCircle, Play, PlayCircle, Terminal } from 'lucide-react';
import { BoundaryAlertIcon } from '@/components/Icons';
import type { ActionRequest, AgentProfile, GraphNode } from '@shared/types';
import {
  EmptyState,
  PillInput,
  PillSelect,
  PrimaryButton,
  SectionCard,
  StatusPill,
  VerdictPill,
} from '@/components/Primitives';

const ROVO_TOOLS = [
  { key: 'aegis-inspect-graph', label: 'aegis-inspect-graph (GET)', desc: 'Inspect live Jira dependency subgraph and provenance for the target issue' },
  { key: 'aegis-simulate-action', label: 'aegis-simulate-action (GET)', desc: 'Zero-mutation Butterfly counterfactual policy simulation on live Jira state' },
  { key: 'aegis-request-governed-action', label: 'aegis-request-governed-action (CREATE)', desc: 'Agent submits a governed transition request through Action Gateway' },
  { key: 'aegis-execute-approved-action', label: 'aegis-execute-approved-action (UPDATE)', desc: 'Revalidate live evidenceFingerprint and execute an approved request' },
  { key: 'aegis-list-findings', label: 'aegis-list-findings (GET)', desc: 'List open Integrity Radar drift findings' },
  { key: 'aegis-prompt-injection-test', label: 'Prompt-Injection Defense Test', desc: 'Injects override text into agent rationale — verifies deterministic policy enforcement ignores free-text overrides' },
] as const;

export function AgentsPage({
  agents,
  nodes,
  requests,
  onToggleAgent,
  onRunHarnessTool,
}: {
  agents: AgentProfile[];
  nodes: GraphNode[];
  requests: ActionRequest[];
  onToggleAgent: (agentId: string) => void;
  onRunHarnessTool: (
    toolKey: string,
    agentId: string,
    args: { targetExternalKey?: string; transitionName?: string }
  ) => Promise<{ verdict: string; output: unknown }>;
}) {
  const [selectedAgentId, setSelectedAgentId] = useState(agents[0]?.agentId ?? 'aegis-guardian');
  const [selectedTool, setSelectedTool] = useState<string>('aegis-inspect-graph');
  const [targetIssueKey, setTargetIssueKey] = useState(nodes[0]?.externalKey ?? '');
  const [transitionName, setTransitionName] = useState('Done');
  const [running, setRunning] = useState(false);
  const [toolOutput, setToolOutput] = useState<{ tool: string; verdict: string; output: unknown } | null>(null);

  useEffect(() => {
    if (!targetIssueKey && nodes[0]) setTargetIssueKey(nodes[0].externalKey);
  }, [nodes, targetIssueKey]);

  useEffect(() => {
    if (agents[0] && !agents.some((a) => a.agentId === selectedAgentId)) {
      setSelectedAgentId(agents[0].agentId);
    }
  }, [agents, selectedAgentId]);

  const agentRequests = requests.filter((r) => r.actorType === 'ROVO_AGENT' || r.actorType === 'MCP_AGENT');

  return (
    <div className="space-y-4">
      <div
        className="flex items-start gap-3 rounded-[20px] px-4 py-3 text-[12px]"
        style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-strong)', color: 'var(--text-secondary)' }}
      >
        <BoundaryAlertIcon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
        <div>
          <strong style={{ color: 'var(--text-primary)' }}>Honest Agent Visibility Scope:</strong> AEGIS attributes and governs agents
          routed through <code className="font-mono-tabular">rovo:agent</code> (<code className="font-mono-tabular">aegis-guardian</code>) or the
          Action Gateway. Unconfigured external scripts calling Jira REST APIs directly with personal tokens are outside Preventive coverage.
        </div>
      </div>

      <SectionCard
        title="Governed Agent Profiles & Emergency Kill Switch"
        subtitle="The LLM explains, investigates, drafts, and proposes. AEGIS's deterministic engine always decides."
      >
        {agents.length === 0 ? (
          <EmptyState
            title="Loading Rovo Agent Profile"
            description="Open AEGIS inside Jira Cloud to view and control the registered AEGIS Guardian Rovo Agent."
          />
        ) : (
          <div className="grid gap-3.5 md:grid-cols-2">
            {agents.map((agent) => (
              <div
                key={agent.agentId}
                className="rounded-[20px] p-4 space-y-3"
                style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-2xl" style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent)' }}>
                      <Bot className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="font-semibold text-[12.5px]">{agent.displayName}</div>
                      <div className="font-mono-tabular text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {agent.agentId} · {agent.channel}
                      </div>
                    </div>
                  </div>
                  <StatusPill status={agent.status} />
                </div>

                <div className="flex items-center justify-between text-[11.5px] font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
                  <span>Cap: {agent.maxRequestsPerMinute}/min</span>
                  <span>Reqs: {agent.requestsLastHour}</span>
                  <span style={{ color: agent.blockedLastHour > 0 ? 'var(--sem-block-fg)' : undefined }}>
                    Blocked: {agent.blockedLastHour}
                  </span>
                </div>

                <div className="flex items-center justify-end pt-1">
                  <PrimaryButton
                    variant={agent.status === 'ACTIVE' ? 'danger' : 'accent'}
                    size="sm"
                    onClick={() => onToggleAgent(agent.agentId)}
                  >
                    {agent.status === 'ACTIVE' ? (
                      <>
                        <PauseCircle className="h-3.5 w-3.5" /> Pause Agent
                      </>
                    ) : (
                      <>
                        <PlayCircle className="h-3.5 w-3.5" /> Resume Agent
                      </>
                    )}
                  </PrimaryButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Live Rovo Guardian & MCP Tool Harness"
        subtitle="Invokes the exact same deterministic Forge backend action handlers registered on the rovo:agent module against real Jira issues."
        ambientTone="lavender"
      >
        <div className="grid gap-3 md:grid-cols-12 items-end">
          <div className="md:col-span-3">
            <label className="block text-[11px] mb-1.5" style={{ color: 'var(--text-muted)' }}>Target Issue Key</label>
            <PillInput
              value={targetIssueKey}
              onChange={(e) => setTargetIssueKey(e.target.value.toUpperCase())}
              placeholder="e.g. ITO-9540"
              className="w-full font-mono-tabular"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] mb-1.5" style={{ color: 'var(--text-muted)' }}>Transition</label>
            <PillInput
              value={transitionName}
              onChange={(e) => setTransitionName(e.target.value)}
              placeholder="Done"
              className="w-full"
            />
          </div>
          <div className="md:col-span-5">
            <label className="block text-[11px] mb-1.5" style={{ color: 'var(--text-muted)' }}>Rovo / MCP Tool</label>
            <PillSelect value={selectedTool} onChange={(e) => setSelectedTool(e.target.value)} className="w-full">
              {ROVO_TOOLS.map((t) => (
                <option key={t.key} value={t.key}>{t.label}</option>
              ))}
            </PillSelect>
          </div>
          <div className="md:col-span-2">
            <PrimaryButton
              variant="primary"
              className="w-full"
              disabled={running}
              onClick={async () => {
                setRunning(true);
                try {
                  const res = await onRunHarnessTool(selectedTool, selectedAgentId, {
                    targetExternalKey: targetIssueKey.trim(),
                    transitionName: transitionName.trim(),
                  });
                  setToolOutput({ tool: selectedTool, ...res });
                } catch (err) {
                  setToolOutput({
                    tool: selectedTool,
                    verdict: 'BLOCK',
                    output: { error: err instanceof Error ? err.message : 'Tool invocation failed' },
                  });
                } finally {
                  setRunning(false);
                }
              }}
            >
              <Play className="h-3.5 w-3.5" />
              {running ? 'Running...' : 'Invoke'}
            </PrimaryButton>
          </div>
        </div>

        <p className="mt-2.5 text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
          {ROVO_TOOLS.find((t) => t.key === selectedTool)?.desc}
        </p>

        {toolOutput && (
          <div className="mt-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[11.5px] font-semibold">
                <Terminal className="h-3.5 w-3.5" /> Tool Response: {toolOutput.tool}
              </span>
              <VerdictPill verdict={(toolOutput.verdict as 'ALLOW' | 'REVIEW' | 'BLOCK') || 'BLOCK'} />
            </div>
            <pre
              className="max-h-64 overflow-auto rounded-2xl p-3.5 text-[11px] font-mono-tabular"
              style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-subtle)' }}
            >
              {JSON.stringify(toolOutput.output, null, 2)}
            </pre>
          </div>
        )}
      </SectionCard>

      <SectionCard title="Attributable Agent Action History">
        {agentRequests.length === 0 ? (
          <p className="text-[12px] py-3" style={{ color: 'var(--text-muted)' }}>
            No governed agent requests recorded yet. Invoke <code className="font-mono-tabular">aegis-request-governed-action</code> above or via Ask Rovo.
          </p>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {agentRequests.map((r) => (
              <div key={r.id} className="flex items-center justify-between py-2.5 text-[12px]">
                <div>
                  <span className="font-mono-tabular font-semibold">{r.agentId ?? r.actorType}</span>
                  <span className="mx-2" style={{ color: 'var(--text-muted)' }}>→</span>
                  <span className="font-mono-tabular" style={{ color: 'var(--accent)' }}>
                    {r.targetExternalKey} ({r.parameters.transitionName})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <VerdictPill verdict={r.verdict} />
                  <StatusPill status={r.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
