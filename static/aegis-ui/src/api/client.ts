// Typed Forge Bridge + Automatic Local Simulator Fallback Client
// When embedded inside Jira Cloud, calls live `@forge/bridge` invoke().
// When running locally (`vite dev`) or if a backend resolver is not yet deployed, falls back cleanly to localSimulator.

import { invoke, view, events, router } from '@forge/bridge';
import type { ApiResponse } from '@shared/types';

export function isRunningInsideForge(): boolean {
  try {
    return typeof window !== 'undefined' && window.parent !== window && Boolean((window as unknown as Record<string, unknown>).__bridge);
  } catch {
    return false;
  }
}

export async function initForgeTheme(): Promise<'light' | 'dark'> {
  try {
    await view.theme.enable();
    const mode = document.documentElement.getAttribute('data-color-mode');
    return mode === 'light' ? 'light' : 'dark';
  } catch {
    // Local dev fallback
    const saved = localStorage.getItem('aegis-theme');
    const mode = saved === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-color-mode', mode);
    return mode;
  }
}

export async function getForgeViewContext(): Promise<{ moduleKey?: string; issueKey?: string }> {
  try {
    const ctx = (await view.getContext()) as {
      moduleKey?: string;
      extension?: { issue?: { key?: string } };
    };
    return {
      moduleKey: ctx?.moduleKey,
      issueKey: ctx?.extension?.issue?.key,
    };
  } catch {
    const params = new URLSearchParams(window.location.search);
    return {
      moduleKey: params.get('surface') === 'issue-panel' ? 'aegis-issue-panel' : 'aegis-global-page',
      issueKey: params.get('issueKey') ?? 'REL-101',
    };
  }
}

export async function invokeBridgeOrFallback<T>(
  resolverName: string,
  payload: Record<string, unknown>,
  fallbackFn: () => T | Promise<T>
): Promise<T> {
  if (isRunningInsideForge()) {
    try {
      const res = (await invoke(resolverName, payload)) as ApiResponse<T>;
      if (res && typeof res === 'object' && 'ok' in res) {
        if (res.ok) return res.data;
        throw new Error(`${res.error.code}: ${res.error.message}`);
      }
      return res as unknown as T;
    } catch (err) {
      // If Dev 1 hasn't wired this specific resolver yet, fall back smoothly in dev
      console.warn(`[AEGIS Bridge] Resolver "${resolverName}" fallback:`, err);
      return await fallbackFn();
    }
  }
  return await fallbackFn();
}

export function subscribeToJiraIssueChanges(onChanged: () => void): () => void {
  if (!isRunningInsideForge()) return () => {};
  let unsub: (() => void) | undefined;
  events
    .on('JIRA_ISSUE_CHANGED', () => onChanged())
    .then((sub) => {
      unsub = () => sub.unsubscribe();
    })
    .catch(() => {});
  return () => {
    if (unsub) unsub();
  };
}

export async function navigateToIssueOrGlobal(url: string): Promise<void> {
  if (isRunningInsideForge()) {
    try {
      await router.navigate(url);
      return;
    } catch {
      // fall through
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}
