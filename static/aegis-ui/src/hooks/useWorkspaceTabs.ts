import { useCallback, useReducer } from 'react';
import type { ActionType } from '@shared/types';

export type NavPageId =
  | 'overview'
  | 'radar'
  | 'graph'
  | 'simulation'
  | 'policies'
  | 'gateway'
  | 'approvals'
  | 'agents'
  | 'ledger'
  | 'integrations'
  | 'settings';

export interface PerTabViewState {
  targetKey?: string;
  actionType?: ActionType;
  transition?: string;
  compareMode?: boolean;
  projectFilter?: string;
  searchQuery?: string;
  filterTab?: string;
  selectedAgentId?: string;
  selectedToolKey?: string;
  timeframe?: 'DAY' | 'WK' | 'MO';
}

export interface WorkspaceTab {
  id: string;
  page: NavPageId;
  title: string;
  badgeText?: string;
  tone?: 'emerald' | 'lavender' | 'amber' | 'coral';
  pinned?: boolean;
  viewState: PerTabViewState;
}

const DEFAULT_TABS: WorkspaceTab[] = [
  {
    id: 'tab-overview',
    page: 'overview',
    title: 'Overview',
    tone: 'emerald',
    pinned: true,
    viewState: { timeframe: 'WK' },
  },
  {
    id: 'tab-graph-main',
    page: 'graph',
    title: 'Graph · MeridianPay',
    tone: 'lavender',
    viewState: { projectFilter: 'ALL', searchQuery: '' },
  },
  {
    id: 'tab-sim-rel101',
    page: 'simulation',
    title: 'Butterfly · REL-101',
    badgeText: 'REL-101',
    tone: 'amber',
    viewState: {
      targetKey: 'REL-101',
      actionType: 'JIRA_TRANSITION_ISSUE',
      transition: 'Approved',
      compareMode: false,
    },
  },
  {
    id: 'tab-gateway',
    page: 'gateway',
    title: 'Action Gateway',
    tone: 'lavender',
    viewState: { targetKey: 'REL-101', transition: 'Approved' },
  },
];

export const PAGE_DEFAULT_TITLES: Record<NavPageId, { title: string; tone: WorkspaceTab['tone'] }> = {
  overview: { title: 'Overview', tone: 'emerald' },
  radar: { title: 'Integrity Radar', tone: 'coral' },
  graph: { title: 'Organizational Graph', tone: 'lavender' },
  simulation: { title: 'Simulation Lab', tone: 'amber' },
  policies: { title: 'Policy Studio', tone: 'lavender' },
  gateway: { title: 'Action Gateway', tone: 'emerald' },
  approvals: { title: 'Approval Center', tone: 'amber' },
  agents: { title: 'Agents & MCP', tone: 'lavender' },
  ledger: { title: 'Evidence Ledger', tone: 'emerald' },
  integrations: { title: 'Coverage Map', tone: 'lavender' },
  settings: { title: 'Settings', tone: 'lavender' },
};

interface TabsStoreState {
  tabs: WorkspaceTab[];
  activeTabId: string;
}

type TabsAction =
  | { type: 'SELECT_TAB'; tabId: string }
  | {
      type: 'FOCUS_OR_OPEN_PAGE';
      newId: string;
      page: NavPageId;
      title?: string;
      viewState?: PerTabViewState;
      forceNew?: boolean;
    }
  | {
      type: 'OPEN_NEW_TAB';
      newId: string;
      page: NavPageId;
      title: string;
      viewState: PerTabViewState;
      tone?: WorkspaceTab['tone'];
    }
  | { type: 'CLOSE_TAB'; tabId: string }
  | { type: 'UPDATE_TAB_STATE'; tabId: string; patch: Partial<PerTabViewState>; newTitle?: string };

/**
 * Pure, atomic reducer updating `tabs` and `activeTabId` together.
 * Eliminates StrictMode double-invocation ID mismatches that previously caused fallback to Overview!
 */
function tabsReducer(state: TabsStoreState, action: TabsAction): TabsStoreState {
  switch (action.type) {
    case 'SELECT_TAB': {
      if (!state.tabs.some((t) => t.id === action.tabId)) return state;
      return { ...state, activeTabId: action.tabId };
    }

    case 'FOCUS_OR_OPEN_PAGE': {
      if (!action.forceNew) {
        const existing = state.tabs.find((t) => {
          if (t.page !== action.page) return false;
          if (action.viewState?.targetKey) {
            return t.viewState.targetKey === action.viewState.targetKey;
          }
          return true;
        });
        if (existing) {
          const updatedTabs = action.viewState
            ? state.tabs.map((t) =>
                t.id === existing.id ? { ...t, viewState: { ...t.viewState, ...action.viewState } } : t
              )
            : state.tabs;
          return {
            tabs: updatedTabs,
            activeTabId: existing.id,
          };
        }
      }

      const meta = PAGE_DEFAULT_TITLES[action.page];
      const suffix = action.viewState?.targetKey ? ` · ${action.viewState.targetKey}` : '';
      const newTab: WorkspaceTab = {
        id: action.newId,
        page: action.page,
        title: action.title ?? `${meta.title}${suffix}`,
        badgeText: action.viewState?.targetKey,
        tone: meta.tone,
        viewState: action.viewState ?? {},
      };
      return {
        tabs: [...state.tabs, newTab],
        activeTabId: action.newId,
      };
    }

    case 'OPEN_NEW_TAB': {
      const newTab: WorkspaceTab = {
        id: action.newId,
        page: action.page,
        title: action.title,
        badgeText: action.viewState.targetKey,
        tone: action.tone ?? PAGE_DEFAULT_TITLES[action.page].tone,
        viewState: action.viewState,
      };
      return {
        tabs: [...state.tabs, newTab],
        activeTabId: action.newId,
      };
    }

    case 'CLOSE_TAB': {
      if (state.tabs.length <= 1) return state;
      const idx = state.tabs.findIndex((t) => t.id === action.tabId);
      if (idx === -1) return state;
      const target = state.tabs[idx];
      if (target.pinned && state.tabs.length > 1) return state;

      const nextTabs = state.tabs.filter((t) => t.id !== action.tabId);
      let nextActiveId = state.activeTabId;
      if (state.activeTabId === action.tabId) {
        const fallback = nextTabs[Math.max(0, idx - 1)] ?? nextTabs[0];
        nextActiveId = fallback.id;
      }
      return {
        tabs: nextTabs,
        activeTabId: nextActiveId,
      };
    }

    case 'UPDATE_TAB_STATE': {
      return {
        ...state,
        tabs: state.tabs.map((t) =>
          t.id === action.tabId
            ? {
                ...t,
                title: action.newTitle ?? t.title,
                viewState: { ...t.viewState, ...action.patch },
              }
            : t
        ),
      };
    }
  }
}

let tabSeqCounter = 100;
function nextDeterministicTabId(page: NavPageId): string {
  tabSeqCounter += 1;
  return `tab-${page}-${tabSeqCounter}`;
}

export function useWorkspaceTabs() {
  const [state, dispatch] = useReducer(tabsReducer, {
    tabs: DEFAULT_TABS,
    activeTabId: DEFAULT_TABS[0].id,
  });

  const activeTab = state.tabs.find((t) => t.id === state.activeTabId) ?? state.tabs[0];

  const setActiveTabId = useCallback((tabId: string) => {
    dispatch({ type: 'SELECT_TAB', tabId });
  }, []);

  const focusOrOpenPageTab = useCallback(
    (page: NavPageId, custom?: { title?: string; viewState?: PerTabViewState; forceNew?: boolean }) => {
      dispatch({
        type: 'FOCUS_OR_OPEN_PAGE',
        newId: nextDeterministicTabId(page),
        page,
        title: custom?.title,
        viewState: custom?.viewState,
        forceNew: custom?.forceNew,
      });
    },
    []
  );

  const openInNewTab = useCallback(
    (page: NavPageId, title: string, viewState: PerTabViewState = {}, tone?: WorkspaceTab['tone']) => {
      dispatch({
        type: 'OPEN_NEW_TAB',
        newId: nextDeterministicTabId(page),
        page,
        title,
        viewState,
        tone,
      });
    },
    []
  );

  const closeTab = useCallback((tabId: string) => {
    dispatch({ type: 'CLOSE_TAB', tabId });
  }, []);

  const updateTabViewState = useCallback((tabId: string, patch: Partial<PerTabViewState>, newTitle?: string) => {
    dispatch({ type: 'UPDATE_TAB_STATE', tabId, patch, newTitle });
  }, []);

  return {
    tabs: state.tabs,
    activeTab,
    activeTabId: activeTab.id,
    setActiveTabId,
    focusOrOpenPageTab,
    openInNewTab,
    closeTab,
    updateTabViewState,
  };
}
