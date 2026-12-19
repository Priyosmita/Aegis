import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Activity,
  Bot,
  CheckSquare,
  Compass,
  FileCode2,
  GitBranch,
  Plug,
  Plus,
  Radar,
  ScrollText,
  Settings,
  X,
} from 'lucide-react';
import { AirlockGateIcon, BifurcateIcon } from '@/components/Icons';
import type { NavPageId, WorkspaceTab } from '@/hooks/useWorkspaceTabs';

const TAB_ICONS: Record<NavPageId, React.ComponentType<{ className?: string }>> = {
  overview: Compass,
  radar: Radar,
  graph: GitBranch,
  simulation: BifurcateIcon,
  policies: FileCode2,
  gateway: AirlockGateIcon,
  approvals: CheckSquare,
  agents: Bot,
  ledger: ScrollText,
  integrations: Plug,
  settings: Settings,
};

const TONE_DOT_COLORS: Record<NonNullable<WorkspaceTab['tone']>, string> = {
  emerald: '#4ade80',
  lavender: '#c4b5fd',
  amber: '#fbbf24',
  coral: '#fb7185',
};

const QUICK_NEW_TAB_PRESETS: Array<{ label: string; page: NavPageId; targetKey?: string; tone: WorkspaceTab['tone'] }> = [
  { label: 'Butterfly · REL-101 (Release Gate)', page: 'simulation', targetKey: 'REL-101', tone: 'amber' },
  { label: 'Butterfly · INC-77 (Restricted Unknown)', page: 'simulation', targetKey: 'INC-77', tone: 'coral' },
  { label: 'Organizational Graph · MeridianPay', page: 'graph', tone: 'lavender' },
  { label: 'Action Gateway Queue', page: 'gateway', tone: 'emerald' },
  { label: 'Approval Center (SoD Review)', page: 'approvals', tone: 'amber' },
  { label: 'Agents & MCP Tool Harness', page: 'agents', tone: 'lavender' },
  { label: 'Hash-Chained Evidence Ledger', page: 'ledger', tone: 'emerald' },
];

export function WorkspaceTabBar({
  tabs,
  activeTabId,
  hasStaleAlert,
  onSelectTab,
  onCloseTab,
  onNewPresetTab,
}: {
  tabs: WorkspaceTab[];
  activeTabId: string;
  hasStaleAlert: boolean;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onNewPresetTab: (preset: { label: string; page: NavPageId; targetKey?: string; tone: WorkspaceTab['tone'] }) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = tabRefs.current[activeTabId];
    if (el) {
      el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    }
  }, [activeTabId, tabs.length]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [menuOpen]);

  return (
    <div className="relative flex items-center gap-2 min-w-0 flex-1 max-w-full lg:max-w-3xl">
      {/* Image-4 Deep Inset Capsule Track — no conflicting layout projection on individual items */}
      <div
        role="tablist"
        aria-label="Open workspace tabs"
        className="capsule-track no-scrollbar flex items-center gap-1 overflow-x-auto p-1 min-w-0 flex-1 sm:flex-initial"
      >
        {tabs.map((tab) => {
          const Icon = TAB_ICONS[tab.page];
          const isSelected = tab.id === activeTabId;
          const dotColor =
            hasStaleAlert && (tab.page === 'approvals' || tab.page === 'radar' || tab.page === 'gateway')
              ? '#fb7185'
              : TONE_DOT_COLORS[tab.tone ?? 'lavender'];

          return (
            <div key={tab.id} className="relative flex shrink-0 items-center">
              {isSelected && (
                <motion.div
                  layoutId="aegis-active-tab-capsule"
                  transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                  className="pointer-events-none absolute inset-0 rounded-full"
                  style={{
                    backgroundColor: 'var(--bg-pill)',
                    border: '1px solid var(--border-strong)',
                    boxShadow: 'var(--active-tab-shadow)',
                  }}
                />
              )}

              <button
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectTab(tab.id)}
                onAuxClick={(e) => {
                  if (e.button === 1 && !tab.pinned) {
                    e.preventDefault();
                    onCloseTab(tab.id);
                  }
                }}
                className="group relative z-10 flex items-center gap-2 rounded-full px-3 py-1.5 sm:px-3.5 text-[11.5px] sm:text-[12px] font-medium transition-colors duration-150 cursor-pointer select-none"
                style={{
                  color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${isSelected ? 'dot-pulse' : 'opacity-65'}`}
                  style={{
                    backgroundColor: dotColor,
                    boxShadow: isSelected ? `0 0 10px ${dotColor}` : 'none',
                  }}
                />
                <Icon className="h-3.5 w-3.5 shrink-0 opacity-85" />
                <span className="max-w-[120px] sm:max-w-[155px] truncate">{tab.title}</span>

                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0.5 left-1/2 h-[2px] w-4 -translate-x-1/2 rounded-full"
                    style={{ backgroundColor: dotColor }}
                  />
                )}

                {!tab.pinned && tabs.length > 1 && (
                  <span
                    role="button"
                    tabIndex={-1}
                    aria-label={`Close ${tab.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseTab(tab.id);
                    }}
                    className="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full opacity-55 transition-opacity hover:opacity-100 hover:bg-white/10"
                  >
                    <X className="h-2.5 w-2.5" />
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* '+' New Multitasking Tab Launcher */}
      <div ref={menuRef} className="relative shrink-0">
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full cursor-pointer transition-transform active:scale-95"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-secondary)',
            boxShadow: 'var(--card-shadow)',
          }}
          title="Open new multitasking workspace tab"
          aria-label="Open new workspace tab"
          aria-expanded={menuOpen}
        >
          <Plus className="h-4 w-4" />
        </button>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 520, damping: 36 }}
              className="absolute right-0 sm:left-0 sm:right-auto top-11 z-50 w-72 rounded-[20px] p-2"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-strong)',
                boxShadow: '0 22px 48px rgba(0,0,0,0.6)',
              }}
            >
              <div className="px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Spawn Parallel Workspace Tab
              </div>
              <div className="space-y-0.5">
                {QUICK_NEW_TAB_PRESETS.map((preset) => {
                  const Icon = TAB_ICONS[preset.page];
                  const dotColor = TONE_DOT_COLORS[preset.tone ?? 'lavender'];
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        onNewPresetTab(preset);
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12px] transition-colors cursor-pointer hover:bg-white/5"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: dotColor }} />
                      <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" />
                      <span className="truncate">{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
