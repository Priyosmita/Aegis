import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { aegisBridge } from '@/api/bridge';
import { getForgeViewContext, initForgeTheme, isRunningInsideForge, subscribeToJiraIssueChanges } from '@/api/client';
import { useAegisData } from '@/hooks/useAegisData';
import { useWorkspaceTabs, type WorkspaceTab } from '@/hooks/useWorkspaceTabs';
import { GlobalAppShell } from '@/layouts/GlobalAppShell';
import { OverviewPage } from '@/pages/OverviewPage';
import { IntegrityRadarPage } from '@/pages/IntegrityRadarPage';
import { GraphPage } from '@/pages/GraphPage';
import { SimulationLabPage } from '@/pages/SimulationLabPage';
import { PolicyStudioPage } from '@/pages/PolicyStudioPage';
import { ActionGatewayPage } from '@/pages/ActionGatewayPage';
import { ApprovalCenterPage } from '@/pages/ApprovalCenterPage';
import { AgentsPage } from '@/pages/AgentsPage';
import { EvidenceLedgerPage } from '@/pages/EvidenceLedgerPage';
import { IntegrationsPage } from '@/pages/IntegrationsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { IssuePanelView } from '@/pages/IssuePanelView';

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [embeddedJiraIssuePanel, setEmbeddedJiraIssuePanel] = useState(false);
  const [issuePanelModalOpen, setIssuePanelModalOpen] = useState(false);
  const [issueKey, setIssueKey] = useState<string>('');

  const {
    tabs,
    activeTab,
    activeTabId,
    setActiveTabId,
    focusOrOpenPageTab,
    openInNewTab,
    closeTab,
    updateTabViewState,
  } = useWorkspaceTabs();

  const moduleKey = embeddedJiraIssuePanel ? 'aegis-issue-panel' : 'aegis-global-page';
  const {
    bootstrap,
    metrics,
    subgraph,
    nodes,
    policies,
    actionRequests,
    findings,
    ledger,
    agents,
    roleAssignments,
    coverage,
    invalidateAll,
  } = useAegisData(moduleKey, issueKey);

  const refresh = useCallback(() => {
    invalidateAll();
  }, [invalidateAll]);

  useEffect(() => {
    initForgeTheme().then(setTheme);
    getForgeViewContext().then((ctx) => {
      if (ctx.issueKey) setIssueKey(ctx.issueKey);
      const isPanelKey = ctx.moduleKey === 'aegis-hello-world-panel' || ctx.moduleKey === 'aegis-issue-panel';
      if (isPanelKey && isRunningInsideForge()) {
        setEmbeddedJiraIssuePanel(true);
      } else if (isPanelKey) {
        setIssuePanelModalOpen(true);
      }
    });
    return subscribeToJiraIssueChanges(() => refresh());
  }, [refresh]);

  useEffect(() => {
    if (!issuePanelModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIssuePanelModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [issuePanelModalOpen]);

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-color-mode', next);
    localStorage.setItem('aegis-theme', next);
  };

  const openButterflyTab = useCallback(
    (targetIssueKey: string) => {
      openInNewTab(
        'simulation',
        `Butterfly · ${targetIssueKey}`,
        {
          targetKey: targetIssueKey,
          actionType: 'JIRA_TRANSITION_ISSUE',
          transition: 'Done',
          compareMode: false,
        },
        'amber'
      );
    },
    [openInNewTab]
  );

  const resolvedIssueKey = issueKey || nodes[0]?.externalKey || '';
  const issueNode =
    nodes.find((n) => n.externalKey === resolvedIssueKey) ??
    nodes[0] ?? {
      id: `live-${resolvedIssueKey || 'pending'}`,
      cloudId: '',
      nodeType: 'WORK_ITEM' as const,
      externalKey: resolvedIssueKey || 'JIRA',
      title: 'Syncing live issue from Jira…',
      projectKey: resolvedIssueKey.split('-')[0] || 'JIRA',
      statusName: 'Unsynced',
      statusCategory: 'new' as const,
      issueType: 'Issue',
      labels: [],
      metadata: {},
      provenance: {
        source: 'JIRA_REST_V3' as const,
        sourceId: resolvedIssueKey || 'pending',
        fetchedAt: new Date().toISOString(),
        status: 'MISSING' as const,
        confidence: 0,
      },
      updatedAt: new Date().toISOString(),
    };

  if (embeddedJiraIssuePanel) {
    return (
      <div className="p-2" style={{ backgroundColor: 'var(--bg-canvas)' }}>
        <IssuePanelView
          issueKey={issueNode.externalKey}
          node={issueNode}
          activeRequests={actionRequests}
          openFindings={findings}
          onSimulate={(key, transition) => aegisBridge.runButterflySimulation(key, 'JIRA_TRANSITION_ISSUE', transition)}
          onRequestTransition={(key, transition, rationale) => {
            void aegisBridge
              .requestGovernedAction({
                targetExternalKey: key,
                actionType: 'JIRA_TRANSITION_ISSUE',
                transitionName: transition,
                rationale,
                actorType: 'HUMAN',
              })
              .then(() => refresh());
          }}
        />
      </div>
    );
  }

  const renderTabContent = (tab: WorkspaceTab) => {
    switch (tab.page) {
      case 'overview':
        return (
          <OverviewPage
            bootstrap={bootstrap}
            metrics={metrics}
            nodes={nodes}
            findings={findings}
            actionRequests={actionRequests}
            ledger={ledger}
            timeframe={tab.viewState.timeframe ?? 'WK'}
            onChangeTimeframe={(tf) => updateTabViewState(tab.id, { timeframe: tf })}
            onNavigate={(page) => focusOrOpenPageTab(page)}
            onOpenNewSimTab={openButterflyTab}
            onQuickSyncJira={async () => {
              await aegisBridge.syncJiraProjects([], false);
              refresh();
            }}
          />
        );

      case 'radar':
        return (
          <IntegrityRadarPage
            findings={findings}
            onScanNow={async () => {
              const res = await aegisBridge.runRadarScanNow();
              refresh();
              return res;
            }}
            onAcknowledge={(id) => {
              void aegisBridge.acknowledgeFinding(id).then(() => refresh());
            }}
            onInspectButterflyInNewTab={openButterflyTab}
          />
        );

      case 'graph':
        return (
          <GraphPage
            subgraph={subgraph}
            projectFilter={tab.viewState.projectFilter ?? 'ALL'}
            searchQuery={tab.viewState.searchQuery ?? ''}
            onChangeFilter={(project) => updateTabViewState(tab.id, { projectFilter: project })}
            onChangeSearch={(q) => updateTabViewState(tab.id, { searchQuery: q })}
            onSimulateNodeInNewTab={openButterflyTab}
          />
        );

      case 'simulation':
        return (
          <SimulationLabPage
            subgraph={subgraph}
            tabState={tab.viewState}
            onUpdateTabState={(patch, newTitle) => updateTabViewState(tab.id, patch, newTitle)}
            onRunSimulation={(key, actionType, transition) =>
              aegisBridge.runButterflySimulation(key, actionType, transition)
            }
            onPromoteToGateway={(key, actionType, transition) => {
              void aegisBridge
                .requestGovernedAction({
                  targetExternalKey: key,
                  actionType,
                  transitionName: transition,
                  rationale: `Promoted from Butterfly Simulation Tab (${key} → ${transition})`,
                  actorType: 'HUMAN',
                })
                .then(() => {
                  refresh();
                  focusOrOpenPageTab('gateway');
                });
            }}
            onCloneToNewTab={openButterflyTab}
          />
        );

      case 'policies':
        return (
          <PolicyStudioPage
            policies={policies}
            onPublishPolicy={(id) => {
              const targetPol = policies.find((p) => p.id === id);
              void aegisBridge.publishPolicyVersion(id, targetPol?.currentVersion ?? 1).then(() => refresh());
            }}
            onCreateDraft={(input) => {
              void aegisBridge.savePolicyDraft(input).then(() => refresh());
            }}
            onLinkConfluence={async (policyId, confluencePageId) => {
              const res = await aegisBridge.linkConfluencePolicy(policyId, confluencePageId);
              refresh();
              return { driftDetected: res.driftDetected, pageVersion: res.pageVersion };
            }}
          />
        );

      case 'gateway':
        return (
          <ActionGatewayPage
            nodes={nodes}
            requests={actionRequests}
            onRequestAction={(input) => {
              void aegisBridge.requestGovernedAction(input).then(() => refresh());
            }}
            onExecuteAction={async (reqId, actorType, agentId) => {
              const res = await aegisBridge.executeApprovedAction(reqId, actorType, agentId);
              refresh();
              return { ok: res.ok, message: res.message };
            }}
            onInspectSimulationInNewTab={openButterflyTab}
          />
        );

      case 'approvals':
        return (
          <ApprovalCenterPage
            bootstrap={bootstrap}
            requests={actionRequests}
            onDecideApproval={async (id, decision, rationale) => {
              const res = await aegisBridge.decideApproval(id, decision, rationale);
              refresh();
              return res.ok ? { ok: true } : { ok: false, message: res.message };
            }}
          />
        );

      case 'agents':
        return (
          <AgentsPage
            agents={agents}
            nodes={nodes}
            requests={actionRequests}
            onToggleAgent={(agentId) => {
              void aegisBridge.toggleAgentStatus(agentId).then(() => refresh());
            }}
            onRunHarnessTool={async (toolKey, agentId, args) => {
              const res = await aegisBridge.runAgentHarnessTool(toolKey, agentId, args);
              refresh();
              return res;
            }}
          />
        );

      case 'ledger':
        return (
          <EvidenceLedgerPage
            entries={ledger}
            onVerifyChain={() => aegisBridge.verifyLedgerChain()}
          />
        );

      case 'integrations':
        return <IntegrationsPage coverage={coverage} />;

      case 'settings':
        return (
          <SettingsPage
            bootstrap={bootstrap}
            roleAssignments={roleAssignments}
            ledgerCount={ledger.length}
            onResetDemo={() => {
              void aegisBridge.resetGovernanceState().then(() => refresh());
            }}
            onSyncProjects={async (projectKeys) => {
              const res = await aegisBridge.syncJiraProjects(projectKeys, false);
              refresh();
              return res;
            }}
            onUpsertRole={async (input) => {
              await aegisBridge.upsertRoleAssignment(input);
              refresh();
            }}
          />
        );
    }
  };

  return (
    <>
      <GlobalAppShell
        activePage={activeTab.page}
        onNavigateSidebar={(page) => focusOrOpenPageTab(page)}
        tabs={tabs}
        activeTabId={activeTabId}
        onSelectTab={setActiveTabId}
        onCloseTab={closeTab}
        onNewPresetTab={(preset) =>
          openInNewTab(
            preset.page,
            preset.label,
            preset.targetKey
              ? {
                  targetKey: preset.targetKey,
                  actionType: 'JIRA_TRANSITION_ISSUE',
                  transition: 'Done',
                }
              : {},
            preset.tone
          )
        }
        bootstrap={bootstrap}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onSwitchPersona={() => {}}
        onToggleSurfacePreview={() => setIssuePanelModalOpen(true)}
        onScanRadar={() => {
          void aegisBridge.runRadarScanNow().then(() => refresh());
        }}
        badges={{
          openFindings: metrics.openTotalFindings,
          pendingApprovals: metrics.pendingApprovals,
          staleApprovals: metrics.staleApprovals,
        }}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab.id;
          const usesHeavyCanvas = tab.page === 'graph' || tab.page === 'simulation';
          if (!isActive && usesHeavyCanvas) return null;
          return (
            <div key={tab.id} role="tabpanel" aria-label={tab.title} hidden={!isActive}>
              {renderTabContent(tab)}
            </div>
          );
        })}
      </GlobalAppShell>

      <AnimatePresence>
        {issuePanelModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setIssuePanelModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-3 sm:p-6 backdrop-blur-sm cursor-pointer"
            role="dialog"
            aria-modal="true"
            aria-label="Jira Issue Panel Preview"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', stiffness: 480, damping: 36 }}
              className="w-full max-w-2xl cursor-default"
            >
              <IssuePanelView
                issueKey={issueNode.externalKey}
                node={issueNode}
                activeRequests={actionRequests}
                openFindings={findings}
                onSimulate={(key, transition) => aegisBridge.runButterflySimulation(key, 'JIRA_TRANSITION_ISSUE', transition)}
                onRequestTransition={(key, transition, rationale) => {
                  void aegisBridge
                    .requestGovernedAction({
                      targetExternalKey: key,
                      actionType: 'JIRA_TRANSITION_ISSUE',
                      transitionName: transition,
                      rationale,
                      actorType: 'HUMAN',
                    })
                    .then(() => refresh());
                }}
                onOpenGlobal={() => setIssuePanelModalOpen(false)}
                onClose={() => setIssuePanelModalOpen(false)}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default App;
