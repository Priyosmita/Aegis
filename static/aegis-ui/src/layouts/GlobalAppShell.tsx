import React, { useState } from 'react';
import {
  Activity,
  Bot,
  CheckSquare,
  FileCode2,
  GitBranch,
  Layers,
  LayoutDashboard,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  Radar,
  RefreshCw,
  ScrollText,
  Settings,
  Shield,
  Sun,
  UserCheck,
  Zap,
} from 'lucide-react';
import type { BootstrapContext } from '@shared/types';
import { PrimaryButton } from '@/components/Primitives';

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

export const NAV_ITEMS: Array<{ id: NavPageId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'radar', label: 'Integrity Radar', icon: Radar },
  { id: 'graph', label: 'Organizational Graph', icon: GitBranch },
  { id: 'simulation', label: 'Simulation Lab', icon: Activity },
  { id: 'policies', label: 'Policy Studio', icon: FileCode2 },
  { id: 'gateway', label: 'Action Gateway', icon: Zap },
  { id: 'approvals', label: 'Approval Center', icon: CheckSquare },
  { id: 'agents', label: 'Agents', icon: Bot },
  { id: 'ledger', label: 'Evidence Ledger', icon: ScrollText },
  { id: 'integrations', label: 'Integrations', icon: Plug },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function GlobalAppShell({
  activePage,
  onNavigate,
  bootstrap,
  theme,
  onToggleTheme,
  onSwitchPersona,
  onToggleSurfacePreview,
  onScanRadar,
  badges,
  children,
}: {
  activePage: NavPageId;
  onNavigate: (page: NavPageId) => void;
  bootstrap: BootstrapContext;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSwitchPersona: (persona: 'RELEASE_ENG' | 'SECURITY_LEAD') => void;
  onToggleSurfacePreview: () => void;
  onScanRadar: () => void;
  badges: { openFindings: number; pendingApprovals: number; staleApprovals: number };
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const currentNav = NAV_ITEMS.find((n) => n.id === activePage) ?? NAV_ITEMS[0];
  const isSecLead = bootstrap.callerAccountId === 'acc-dev2-sec';

  return (
    <div className="flex min-h-screen w-full" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {/* Collapsible Left Navigation Sidebar */}
      <aside
        className="flex shrink-0 flex-col transition-all duration-150"
        style={{
          width: collapsed ? '56px' : '224px',
          backgroundColor: 'var(--bg-surface)',
          borderRight: '1px solid var(--border-subtle)',
        }}
      >
        {/* Brand Header */}
        <div
          className="flex h-12 items-center justify-between px-3"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2 overflow-hidden">
            <div
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded"
              style={{ backgroundColor: 'var(--text-primary)', color: 'var(--bg-canvas)' }}
            >
              <Shield className="h-3.5 w-3.5" />
            </div>
            {!collapsed && (
              <div className="truncate">
                <span className="text-[13px] font-semibold tracking-tight">AEGIS</span>
                <span className="ml-1.5 text-[10px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
                  v1.0
                </span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="rounded p-1 cursor-pointer hover:opacity-80"
            style={{ color: 'var(--text-muted)' }}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-2" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            const badgeCount =
              item.id === 'radar'
                ? badges.openFindings
                : item.id === 'approvals'
                  ? badges.pendingApprovals + badges.staleApprovals
                  : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                title={collapsed ? item.label : undefined}
                className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[12.5px] font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--bg-hover)' : 'transparent',
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  borderLeft: active ? '2px solid var(--accent)' : '2px solid transparent',
                }}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && badgeCount > 0 && (
                  <span
                    className="rounded px-1.5 py-0.2 text-[10.5px] font-semibold font-mono-tabular"
                    style={{
                      backgroundColor: item.id === 'radar' || badges.staleApprovals > 0 ? 'var(--sem-block-bg)' : 'var(--sem-review-bg)',
                      color: item.id === 'radar' || badges.staleApprovals > 0 ? 'var(--sem-block-fg)' : 'var(--sem-review-fg)',
                    }}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Mode Indicator */}
        {!collapsed && (
          <div className="p-3 text-[11px]" style={{ borderTop: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
            <div className="flex items-center justify-between">
              <span className="font-mono-tabular">
                {bootstrap.bridgeMode === 'FORGE_LIVE' ? 'FORGE LIVE' : 'LOCAL SIM'}
              </span>
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: bootstrap.bridgeMode === 'FORGE_LIVE' ? 'var(--sem-allow-fg)' : 'var(--sem-review-fg)' }}
              />
            </div>
            <p className="mt-1 truncate text-[10.5px]">{bootstrap.callerDisplayName}</p>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Context Bar */}
        <header
          className="flex h-12 shrink-0 items-center justify-between gap-3 px-5"
          style={{ backgroundColor: 'var(--bg-canvas)', borderBottom: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <h1 className="text-[14px] font-semibold tracking-tight truncate">{currentNav.label}</h1>
            {bootstrap.demoMode && (
              <span
                className="rounded px-1.5 py-0.5 text-[10px] font-mono-tabular font-semibold"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                MERIDIANPAY DEMO
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Local Persona Switcher (for testing SoD live!) */}
            {bootstrap.bridgeMode === 'LOCAL_SIMULATOR' && (
              <button
                type="button"
                onClick={() => onSwitchPersona(isSecLead ? 'RELEASE_ENG' : 'SECURITY_LEAD')}
                className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-[11px] font-mono-tabular cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
                title="Switch active user persona to test Separation of Duties (SoD)"
              >
                <UserCheck className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                <span>{isSecLead ? 'SecLead (Approver)' : 'RelEng (Requester)'}</span>
              </button>
            )}

            {/* Toggle Issue Panel Preview in local dev */}
            {bootstrap.bridgeMode === 'LOCAL_SIMULATOR' && (
              <PrimaryButton variant="secondary" size="sm" onClick={onToggleSurfacePreview}>
                <Layers className="h-3.5 w-3.5" />
                Issue Panel View
              </PrimaryButton>
            )}

            <PrimaryButton variant="secondary" size="sm" onClick={onScanRadar}>
              <RefreshCw className="h-3.5 w-3.5" />
              Scan Radar
            </PrimaryButton>

            <button
              type="button"
              onClick={onToggleTheme}
              className="rounded p-1.5 cursor-pointer"
              style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}
              title="Toggle Light / Dark theme"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 overflow-y-auto p-5">{children}</main>
      </div>
    </div>
  );
}
