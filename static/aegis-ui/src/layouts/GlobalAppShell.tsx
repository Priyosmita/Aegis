import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bot,
  CheckSquare,
  FileCode2,
  GitBranch,
  Layers,
  LayoutDashboard,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  Radar,
  RefreshCw,
  ScrollText,
  Settings,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import type { BootstrapContext } from '@shared/types';
import { AegisMark, AirlockGateIcon, BifurcateIcon } from '@/components/Icons';
import { PrimaryButton } from '@/components/Primitives';
import { WorkspaceTabBar } from '@/components/WorkspaceTabBar';
import type { NavPageId, WorkspaceTab } from '@/hooks/useWorkspaceTabs';

export type { NavPageId };

export const NAV_ITEMS: Array<{ id: NavPageId; label: string; icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'radar', label: 'Integrity Radar', icon: Radar },
  { id: 'graph', label: 'Organizational Graph', icon: GitBranch },
  { id: 'simulation', label: 'Simulation Lab', icon: BifurcateIcon },
  { id: 'policies', label: 'Policy Studio', icon: FileCode2 },
  { id: 'gateway', label: 'Action Gateway', icon: AirlockGateIcon },
  { id: 'approvals', label: 'Approval Center', icon: CheckSquare },
  { id: 'agents', label: 'Agents & MCP', icon: Bot },
  { id: 'ledger', label: 'Evidence Ledger', icon: ScrollText },
  { id: 'integrations', label: 'Coverage Map', icon: Plug },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function GlobalAppShell({
  activePage,
  onNavigateSidebar,
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
  onNewPresetTab,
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
  onNavigateSidebar: (page: NavPageId) => void;
  tabs: WorkspaceTab[];
  activeTabId: string;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onNewPresetTab: (preset: { label: string; page: NavPageId; targetKey?: string; tone: WorkspaceTab['tone'] }) => void;
  bootstrap: BootstrapContext;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSwitchPersona: (persona: 'RELEASE_ENG' | 'SECURITY_LEAD') => void;
  onToggleSurfacePreview: () => void;
  onScanRadar: () => void;
  badges: { openFindings: number; pendingApprovals: number; staleApprovals: number };
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<{ id: NavPageId; top: number } | null>(null);
  const isSecLead = bootstrap.callerAccountId === 'acc-dev2-sec';

  const getBadgeCount = (id: NavPageId) =>
    id === 'radar'
      ? badges.openFindings
      : itemHasApprovalBadge(id)
        ? badges.pendingApprovals + badges.staleApprovals
        : 0;

  function itemHasApprovalBadge(id: NavPageId) {
    return id === 'approvals';
  }

  return (
    <div
      className="flex h-dvh w-full overflow-hidden p-0 sm:p-2 md:p-3 sm:gap-2.5 md:gap-3"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* DESKTOP Floating Squircle Sidebar Rail (md+)
          In collapsed mode: width = 72px, px-0, and EVERY row uses `w-full justify-center` so every 42x42 squircle is 100% dead-center horizontally!
          Vertical spacing increased to `gap-3` (12px) between items for calm, airy breathing space. */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 72 : 238 }}
        transition={{ type: 'spring', stiffness: 460, damping: 38 }}
        className={`relative z-30 hidden md:flex h-full shrink-0 flex-col justify-between rounded-[26px] py-4 select-none ${
          collapsed ? 'px-0 items-center' : 'px-3.5'
        }`}
        style={{
          backgroundColor: 'var(--bg-frame)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--card-shadow)',
        }}
      >
        {/* Top Brand Mark — dead-center in collapsed mode */}
        <div className={`mb-4 flex w-full items-center ${collapsed ? 'justify-center' : 'justify-between'}`}>
          <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3 min-w-0'}`}>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[15px] transition-transform active:scale-95 cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-strong)',
                color: 'var(--accent)',
              }}
              title={collapsed ? 'Expand navigation' : 'Collapse to icon rail'}
              aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'}
            >
              <AegisMark className="h-5 w-5" />
            </button>

            {!collapsed && (
              <div className="min-w-0 truncate">
                <div className="text-[14px] font-semibold tracking-tight leading-tight">AEGIS</div>
                <div className="text-[10.5px] font-mono-tabular leading-tight" style={{ color: 'var(--text-muted)' }}>
                  Governance OS
                </div>
              </div>
            )}
          </div>

          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl cursor-pointer transition-colors hover:bg-white/5"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Navigation Options — generous vertical breathing space (`gap-3` = 12px) & dead-center alignment */}
        <nav
          className={`no-scrollbar flex flex-1 flex-col gap-3 overflow-y-auto py-1 ${
            collapsed ? 'w-full items-center' : 'w-full'
          }`}
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            const badgeCount = getBadgeCount(item.id);

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigateSidebar(item.id)}
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setHoveredNav({ id: item.id, top: rect.top + rect.height / 2 });
                }}
                onMouseLeave={() => setHoveredNav((curr) => (curr?.id === item.id ? null : curr))}
                className={`group relative flex shrink-0 items-center rounded-[15px] text-left transition-colors duration-150 cursor-pointer ${
                  collapsed
                    ? 'h-[42px] w-[42px] justify-center mx-auto'
                    : 'w-full justify-between p-1 pr-3'
                }`}
                style={{
                  backgroundColor: !collapsed && active ? 'var(--bg-elevated)' : 'transparent',
                }}
              >
                <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3 min-w-0'}`}>
                  {/* 42x42 Squircle Tile */}
                  <div
                    className="relative flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[15px] transition-colors duration-150"
                    style={{
                      backgroundColor: active ? 'transparent' : 'var(--bg-surface)',
                      color: active ? 'var(--accent-ink)' : 'var(--text-secondary)',
                      border: active ? '1px solid transparent' : '1px solid var(--border-subtle)',
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="aegis-sidebar-active-squircle"
                        transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                        className="pointer-events-none absolute inset-0 rounded-[15px]"
                        style={{
                          backgroundColor: 'var(--accent-solid)',
                          boxShadow: '0 8px 20px rgba(185, 166, 255, 0.28)',
                        }}
                      />
                    )}
                    <Icon className="relative z-10 h-[18px] w-[18px]" />

                    {collapsed && badgeCount > 0 && (
                      <span
                        className="absolute -right-1 -top-1 z-20 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9.5px] font-bold font-mono-tabular"
                        style={{ backgroundColor: '#fb7185', color: '#090a0e' }}
                      >
                        {badgeCount}
                      </span>
                    )}
                  </div>

                  {!collapsed && (
                    <span
                      className="truncate text-[12.5px] font-medium transition-colors duration-150"
                      style={{ color: active ? 'var(--text-primary)' : 'var(--text-secondary)' }}
                    >
                      {item.label}
                    </span>
                  )}
                </div>

                {!collapsed && badgeCount > 0 && (
                  <span
                    className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold font-mono-tabular"
                    style={{
                      backgroundColor: 'var(--sem-block-bg)',
                      color: 'var(--sem-block-fg)',
                    }}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Floating Tooltip Portal-style positioned by exact Y center so overflow-y-auto never clips it */}
        <AnimatePresence>
          {collapsed && hoveredNav && (
            <motion.div
              key={hoveredNav.id}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -4 }}
              transition={{ duration: 0.13 }}
              className="pointer-events-none fixed left-[92px] z-50 -translate-y-1/2 whitespace-nowrap rounded-xl px-3 py-1.5 text-[12px] font-medium"
              style={{
                top: hoveredNav.top,
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-strong)',
                color: 'var(--text-primary)',
                boxShadow: '0 10px 26px rgba(0,0,0,0.55)',
              }}
            >
              {NAV_ITEMS.find((n) => n.id === hoveredNav.id)?.label}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Expand / Mode Footer — dead-center in collapsed mode */}
        <div
          className={`mt-3 pt-3 flex w-full ${collapsed ? 'justify-center' : ''}`}
          style={{ borderTop: '1px solid var(--border-subtle)' }}
        >
          {collapsed ? (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="flex h-[42px] w-[42px] items-center justify-center rounded-[15px] cursor-pointer transition-colors hover:bg-white/5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          ) : (
            <div className="w-full rounded-2xl px-3 py-2 text-[11px]" style={{ backgroundColor: 'var(--bg-surface)' }}>
              <div className="flex items-center justify-between">
                <span className="font-mono-tabular font-semibold" style={{ color: 'var(--accent)' }}>
                  {bootstrap.bridgeMode === 'FORGE_LIVE' ? 'FORGE LIVE' : 'SIMULATOR'}
                </span>
                <span
                  className="h-2 w-2 rounded-full dot-pulse"
                  style={{ backgroundColor: bootstrap.bridgeMode === 'FORGE_LIVE' ? 'var(--sem-allow-fg)' : '#4ade80' }}
                />
              </div>
              <p className="mt-0.5 truncate text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                {bootstrap.callerDisplayName}
              </p>
            </div>
          )}
        </div>
      </motion.aside>

      {/* MOBILE Slide-Over Navigation Drawer (< md) */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 440, damping: 38 }}
              className="relative z-10 flex h-full w-72 max-w-[82vw] flex-col justify-between rounded-r-[26px] p-4"
              style={{
                backgroundColor: 'var(--bg-frame)',
                borderRight: '1px solid var(--border-strong)',
                boxShadow: '0 24px 60px rgba(0,0,0,0.65)',
              }}
            >
              <div className="flex items-center justify-between pb-3" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-[12px]"
                    style={{ backgroundColor: 'var(--accent-solid)', color: 'var(--accent-ink)' }}
                  >
                    <AegisMark className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold">AEGIS</div>
                    <div className="text-[10.5px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
                      Governance OS
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full cursor-pointer"
                  style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
                  aria-label="Close navigation menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav className="my-3 flex-1 space-y-2 overflow-y-auto" aria-label="Mobile navigation">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activePage === item.id;
                  const badgeCount = getBadgeCount(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigateSidebar(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-2xl px-3 py-2 text-left text-[13px] font-medium cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--bg-elevated)' : 'transparent',
                        color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                      }}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className="flex h-8 w-8 items-center justify-center rounded-xl"
                          style={{
                            backgroundColor: active ? 'var(--accent-solid)' : 'var(--bg-surface)',
                            color: active ? 'var(--accent-ink)' : 'var(--text-secondary)',
                          }}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span>{item.label}</span>
                      </span>
                      {badgeCount > 0 && (
                        <span
                          className="rounded-full px-2 py-0.5 text-[10.5px] font-mono-tabular font-semibold"
                          style={{ backgroundColor: 'var(--sem-block-bg)', color: 'var(--sem-block-fg)' }}
                        >
                          {badgeCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <div className="rounded-2xl p-3 text-[11px]" style={{ backgroundColor: 'var(--bg-surface)' }}>
                <div className="font-mono-tabular font-semibold" style={{ color: 'var(--accent)' }}>
                  {bootstrap.callerDisplayName}
                </div>
                <div className="mt-0.5 text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                  Roles: {bootstrap.callerRoles.join(', ')}
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Workspace Frame */}
      <div
        className="relative flex h-full min-w-0 flex-1 flex-col overflow-hidden rounded-none sm:rounded-[24px] md:rounded-[28px]"
        style={{
          backgroundColor: 'var(--bg-frame)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--card-shadow)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28"
          style={{
            background: 'radial-gradient(60% 100% at 35% 0%, rgba(196, 181, 253, 0.13), transparent 75%)',
          }}
        />

        <header
          className="relative z-20 shrink-0 px-3.5 py-2.5 sm:px-5 sm:py-3"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          {/* Mobile Row 1 */}
          <div className="flex items-center justify-between gap-2 md:hidden mb-2.5">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-xl cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-2">
                <AegisMark className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                <span className="text-[13.5px] font-semibold tracking-tight">AEGIS</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {bootstrap.bridgeMode === 'LOCAL_SIMULATOR' && (
                <button
                  type="button"
                  onClick={() => onSwitchPersona(isSecLead ? 'RELEASE_ENG' : 'SECURITY_LEAD')}
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-mono-tabular cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                  title="Switch persona"
                >
                  <UserCheck className="h-3 w-3" style={{ color: 'var(--accent)' }} />
                  <span>{isSecLead ? 'SecLead' : 'RelEng'}</span>
                </button>
              )}

              {bootstrap.bridgeMode === 'LOCAL_SIMULATOR' && (
                <button
                  type="button"
                  onClick={onToggleSurfacePreview}
                  className="flex h-8 w-8 items-center justify-center rounded-full cursor-pointer"
                  style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}
                  title="Issue Panel preview"
                  aria-label="Issue Panel preview"
                >
                  <Layers className="h-3.5 w-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={onScanRadar}
                className="flex h-8 w-8 items-center justify-center rounded-full cursor-pointer"
                style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}
                title="Scan Integrity Radar"
                aria-label="Scan Integrity Radar"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                className="flex h-8 w-8 items-center justify-center rounded-full cursor-pointer"
                style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {/* Multi-Tab Bar + Desktop Actions */}
          <div className="flex items-center justify-between gap-3">
            <WorkspaceTabBar
              tabs={tabs}
              activeTabId={activeTabId}
              hasStaleAlert={badges.staleApprovals > 0 || badges.openFindings > 0}
              onSelectTab={onSelectTab}
              onCloseTab={onCloseTab}
              onNewPresetTab={onNewPresetTab}
            />

            <div className="hidden md:flex shrink-0 items-center gap-2">
              {bootstrap.bridgeMode === 'LOCAL_SIMULATOR' && (
                <button
                  type="button"
                  onClick={() => onSwitchPersona(isSecLead ? 'RELEASE_ENG' : 'SECURITY_LEAD')}
                  className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11.5px] font-mono-tabular cursor-pointer transition-transform active:scale-95"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                  title="Switch active user persona to test Separation of Duties (SoD)"
                >
                  <UserCheck className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                  <span className="hidden lg:inline">{isSecLead ? 'Priya · SecLead' : 'Aarav · RelEng'}</span>
                  <span className="lg:hidden">{isSecLead ? 'SecLead' : 'RelEng'}</span>
                </button>
              )}

              {bootstrap.bridgeMode === 'LOCAL_SIMULATOR' && (
                <PrimaryButton variant="secondary" size="sm" onClick={onToggleSurfacePreview}>
                  <Layers className="h-3.5 w-3.5" />
                  <span className="hidden xl:inline">Issue Panel</span>
                </PrimaryButton>
              )}

              <PrimaryButton variant="secondary" size="sm" onClick={onScanRadar}>
                <RefreshCw className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Scan</span>
              </PrimaryButton>

              <button
                type="button"
                onClick={onToggleTheme}
                className="flex h-8 w-8 items-center justify-center rounded-full cursor-pointer transition-transform active:scale-95"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
                title="Toggle Light / Dark theme"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </header>

        <main className="relative z-10 flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-5 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
