// Typed Forge Bridge + Automatic Local Simulator Fallback Client
// Dynamically imports `@forge/bridge` ONLY when embedded inside a Jira/Forge iframe,
// preventing `@forge/bridge` top-level initialization crashes during local Vite preview.

import type { ApiResponse } from '@shared/types';

type ForgeBridgeModule = typeof import('@forge/bridge');

let bridgePromise: Promise<ForgeBridgeModule> | null = null;

export function isRunningInsideForge(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const win = window as unknown as Record<string, unknown>;
    return window.parent !== window && Boolean(win.__bridge);
  } catch {
    return false;
  }
}

async function getBridge(): Promise<ForgeBridgeModule | null> {
  if (!isRunningInsideForge()) return null;
  if (!bridgePromise) {
    bridgePromise = import('@forge/bridge');
  }
  try {
    return await bridgePromise;
  } catch {
    return null;
  }
}

export async function initForgeTheme(): Promise<'light' | 'dark'> {
  const bridge = await getBridge();
  if (bridge) {
    try {
      await bridge.view.theme.enable();
      const mode = document.documentElement.getAttribute('data-color-mode');
      return mode === 'light' ? 'light' : 'dark';
    } catch {
      // fall through to local preference
    }
  }
  const saved = localStorage.getItem('aegis-theme');
  const mode = saved === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-color-mode', mode);
  return mode;
}

export async function getForgeViewContext(): Promise<{ moduleKey?: string; issueKey?: string }> {
  const bridge = await getBridge();
  if (bridge) {
    try {
      const ctx = (await bridge.view.getContext()) as {
        moduleKey?: string;
        extension?: { issue?: { key?: string } };
      };
      return {
        moduleKey: ctx?.moduleKey,
        issueKey: ctx?.extension?.issue?.key,
      };
    } catch {
      // fall through
    }
  }
  const params = new URLSearchParams(window.location.search);
  return {
    moduleKey: params.get('surface') === 'issue-panel' ? 'aegis-issue-panel' : 'aegis-global-page',
    issueKey: params.get('issueKey') ?? 'REL-101',
  };
}

export async function invokeBridgeOrFallback<T>(
  resolverName: string,
  payload: Record<string, unknown>,
  fallbackFn: () => T | Promise<T>
): Promise<T> {
  const bridge = await getBridge();
  if (bridge) {
    try {
      const res = (await bridge.invoke(resolverName, payload)) as ApiResponse<T>;
      if (res && typeof res === 'object' && 'ok' in res) {
        if (res.ok) return res.data;
        throw new Error(`${res.error.code}: ${res.error.message}`);
      }
      return res as unknown as T;
    } catch (err) {
      console.warn(`[AEGIS Bridge] Resolver "${resolverName}" fallback:`, err);
      return await fallbackFn();
    }
  }
  return await fallbackFn();
}

export function subscribeToJiraIssueChanges(onChanged: () => void): () => void {
  if (!isRunningInsideForge()) return () => {};
  let unsub: (() => void) | undefined;
  let cancelled = false;
  getBridge().then((bridge) => {
    if (!bridge || cancelled) return;
    bridge.events
      .on('JIRA_ISSUE_CHANGED', () => onChanged())
      .then((sub) => {
        if (cancelled) {
          sub.unsubscribe();
        } else {
          unsub = () => sub.unsubscribe();
        }
      })
      .catch(() => {});
  });
  return () => {
    cancelled = true;
    if (unsub) unsub();
  };
}

export async function navigateToIssueOrGlobal(url: string): Promise<void> {
  const bridge = await getBridge();
  if (bridge) {
    try {
      await bridge.router.navigate(url);
      return;
    } catch {
      // fall through
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}
