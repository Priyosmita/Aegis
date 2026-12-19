import React, { useEffect, useId, useRef, useState } from 'react';
import { motion, type MotionStyle } from 'motion/react';
import {
  Check,
  ChevronDown,
  Copy,
  AlertTriangle,
  Clock,
  Lock,
  X,
} from 'lucide-react';
import { AttestedSealIcon, BoundaryAlertIcon } from '@/components/Icons';
import type {
  ActionRequestStatus,
  ApprovalDecision,
  FindingSeverity,
  GovernanceTier,
  GovernanceVerdict,
  KleeneValue,
  ProvenanceStatus,
} from '@shared/types';

export function VerdictPill({ verdict }: { verdict: GovernanceVerdict | 'STALE' | 'UNKNOWN' }) {
  const styles: Record<string, { fg: string; bg: string; border: string }> = {
    ALLOW: { fg: 'var(--sem-allow-fg)', bg: 'var(--sem-allow-bg)', border: 'var(--sem-allow-border)' },
    REVIEW: { fg: 'var(--sem-review-fg)', bg: 'var(--sem-review-bg)', border: 'var(--sem-review-border)' },
    STALE: { fg: 'var(--sem-review-fg)', bg: 'var(--sem-review-bg)', border: 'var(--sem-review-border)' },
    BLOCK: { fg: 'var(--sem-block-fg)', bg: 'var(--sem-block-bg)', border: 'var(--sem-block-border)' },
    UNKNOWN: { fg: 'var(--sem-unknown-fg)', bg: 'var(--sem-unknown-bg)', border: 'var(--sem-unknown-border)' },
  };
  const s = styles[verdict] ?? styles.UNKNOWN;
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide font-mono-tabular whitespace-nowrap"
      style={{ color: s.fg, backgroundColor: s.bg, border: `1px solid ${s.border}` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: s.fg, boxShadow: `0 0 8px ${s.fg}` }} />
      {verdict}
    </span>
  );
}

export function StatusPill({ status }: { status: ActionRequestStatus | ApprovalDecision | string }) {
  const mapped =
    status === 'APPROVED' || status === 'CONSUMED' || status === 'PUBLISHED' || status === 'RESOLVED' || status === 'ACTIVE' || status === 'Done'
      ? 'ALLOW'
      : status === 'PENDING_APPROVAL' || status === 'PENDING' || status === 'STALE' || status === 'DRAFT' || status === 'ACKNOWLEDGED' || status === 'Ready for Approval'
        ? 'REVIEW'
        : status === 'BLOCKED' || status === 'REJECTED' || status === 'FAILED' || status === 'OPEN' || status === 'PAUSED' || status === 'Reopened'
          ? 'BLOCK'
          : 'UNKNOWN';

  const colors = {
    ALLOW: { fg: 'var(--sem-allow-fg)', bg: 'var(--sem-allow-bg)', border: 'var(--sem-allow-border)' },
    REVIEW: { fg: 'var(--sem-review-fg)', bg: 'var(--sem-review-bg)', border: 'var(--sem-review-border)' },
    BLOCK: { fg: 'var(--sem-block-fg)', bg: 'var(--sem-block-bg)', border: 'var(--sem-block-border)' },
    UNKNOWN: { fg: 'var(--sem-unknown-fg)', bg: 'var(--sem-unknown-bg)', border: 'var(--sem-unknown-border)' },
  }[mapped];

  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium font-mono-tabular whitespace-nowrap"
      style={{ color: colors.fg, backgroundColor: colors.bg, border: `1px solid ${colors.border}` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: colors.fg }} />
      {status}
    </span>
  );
}

export function KleeneBadge({ value }: { value: KleeneValue }) {
  const verdict = value === 'TRUE' ? 'ALLOW' : value === 'FALSE' ? 'BLOCK' : 'UNKNOWN';
  return (
    <span
      className="inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold font-mono-tabular"
      style={{
        color: verdict === 'ALLOW' ? 'var(--sem-allow-fg)' : verdict === 'BLOCK' ? 'var(--sem-block-fg)' : 'var(--sem-unknown-fg)',
        backgroundColor: verdict === 'ALLOW' ? 'var(--sem-allow-bg)' : verdict === 'BLOCK' ? 'var(--sem-block-bg)' : 'var(--sem-unknown-bg)',
        border: `1px solid ${verdict === 'ALLOW' ? 'var(--sem-allow-border)' : verdict === 'BLOCK' ? 'var(--sem-block-border)' : 'var(--sem-unknown-border)'}`,
      }}
    >
      {value}
    </span>
  );
}

export function FingerprintChip({
  label,
  hash,
  drifted = false,
}: {
  label?: string;
  hash: string;
  drifted?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const short = `${hash.slice(0, 8)}…${hash.slice(-6)}`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(hash).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Click to copy full SHA-256: ${hash}`}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-mono-tabular transition-transform active:scale-95 cursor-pointer"
      style={{
        backgroundColor: drifted ? 'var(--sem-block-bg)' : 'var(--bg-inset)',
        border: `1px solid ${drifted ? 'var(--sem-block-border)' : 'var(--border-subtle)'}`,
        color: drifted ? 'var(--sem-block-fg)' : 'var(--text-secondary)',
      }}
    >
      {label && <span style={{ color: 'var(--text-muted)' }}>{label}:</span>}
      <span>{short}</span>
      {copied ? <Check className="h-3 w-3" style={{ color: 'var(--sem-allow-fg)' }} /> : <Copy className="h-3 w-3 opacity-70" />}
    </button>
  );
}

export function ProvenanceBadge({ status, source }: { status: ProvenanceStatus; source?: string }) {
  const Icon = status === 'VERIFIED' ? AttestedSealIcon : status === 'RESTRICTED' ? Lock : status === 'STALE' ? Clock : AlertTriangle;
  const fg =
    status === 'VERIFIED'
      ? 'var(--sem-allow-fg)'
      : status === 'STALE'
        ? 'var(--sem-review-fg)'
        : status === 'MISSING'
          ? 'var(--sem-block-fg)'
          : 'var(--sem-unknown-fg)';

  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-mono-tabular whitespace-nowrap"
      style={{ backgroundColor: 'var(--bg-inset)', border: '1px solid var(--border-subtle)', color: fg }}
    >
      <Icon className="h-3 w-3" />
      <span>{status}</span>
      {source === 'DEMO_SYNTHETIC' && (
        <span className="ml-0.5 opacity-75" style={{ color: 'var(--text-muted)' }}>
          · SYNTH
        </span>
      )}
    </span>
  );
}

export function CoverageTierBadge({ tier }: { tier: GovernanceTier }) {
  const map: Record<GovernanceTier, { fg: string; bg: string; border: string }> = {
    PREVENTIVE: { fg: 'var(--sem-allow-fg)', bg: 'var(--sem-allow-bg)', border: 'var(--sem-allow-border)' },
    DETECTIVE: { fg: 'var(--accent)', bg: 'var(--accent-bg)', border: 'var(--border-glow)' },
    ADVISORY: { fg: 'var(--sem-review-fg)', bg: 'var(--sem-review-bg)', border: 'var(--sem-review-border)' },
    UNSUPPORTED: { fg: 'var(--sem-unknown-fg)', bg: 'var(--sem-unknown-bg)', border: 'var(--sem-unknown-border)' },
  };
  const c = map[tier];
  return (
    <span
      className="inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold font-mono-tabular tracking-wide whitespace-nowrap"
      style={{ color: c.fg, backgroundColor: c.bg, border: `1px solid ${c.border}` }}
    >
      {tier}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: FindingSeverity }) {
  const map: Record<FindingSeverity, string> = {
    CRITICAL: 'var(--sem-block-fg)',
    HIGH: 'var(--sem-review-fg)',
    MEDIUM: 'var(--accent)',
    LOW: 'var(--sem-unknown-fg)',
  };
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold font-mono-tabular whitespace-nowrap"
      style={{ color: map[severity], backgroundColor: 'var(--bg-inset)' }}
    >
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: map[severity], boxShadow: `0 0 8px ${map[severity]}` }} />
      {severity}
    </span>
  );
}

/** Mobile-scrollable Segmented Pill Switcher */
export function SegmentedPills<T extends string>({
  options,
  value,
  onChange,
  layoutGroupId,
}: {
  options: Array<{ value: T; label: string; count?: number }>;
  value: T;
  onChange: (next: T) => void;
  layoutGroupId: string;
}) {
  return (
    <div className="capsule-track no-scrollbar inline-flex max-w-full items-center gap-1 overflow-x-auto p-1">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className="relative shrink-0 rounded-full px-3 py-1 text-[11.5px] font-medium transition-colors cursor-pointer select-none"
            style={{ color: active ? 'var(--text-primary)' : 'var(--text-muted)' }}
          >
            {active && (
              <motion.span
                layoutId={layoutGroupId}
                transition={{ type: 'spring', stiffness: 520, damping: 38 }}
                className="pointer-events-none absolute inset-0 rounded-full"
                style={{
                  backgroundColor: 'var(--bg-pill)',
                  border: '1px solid var(--border-strong)',
                  boxShadow: 'var(--active-tab-shadow)',
                }}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <span>{opt.label}</span>
              {typeof opt.count === 'number' && (
                <span className="font-mono-tabular text-[10.5px] opacity-75">{opt.count}</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function SectionCard({
  title,
  subtitle,
  actions,
  children,
  className = '',
  ambientTone,
}: {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  ambientTone?: 'lavender' | 'emerald' | 'amber' | 'coral';
}) {
  const glowMap = {
    lavender: 'radial-gradient(120% 70% at 50% 0%, rgba(196, 181, 253, 0.11), transparent 70%)',
    emerald: 'radial-gradient(120% 70% at 50% 100%, rgba(74, 222, 128, 0.10), transparent 70%)',
    amber: 'radial-gradient(120% 80% at 50% 100%, rgba(245, 158, 11, 0.15), transparent 70%)',
    coral: 'radial-gradient(120% 80% at 50% 100%, rgba(251, 113, 133, 0.14), transparent 70%)',
  };

  return (
    <section className={`bento-card relative overflow-hidden ${className}`}>
      {ambientTone && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: glowMap[ambientTone] }}
        />
      )}
      {(title || actions) && (
        <div
          className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          <div className="min-w-0">
            {title && (
              <h3 className="text-[13.5px] font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="mt-0.5 text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                {subtitle}
              </p>
            )}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2 max-w-full">{actions}</div>}
        </div>
      )}
      <div className="relative z-10 p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function PrimaryButton({
  children,
  onClick,
  disabled,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  title,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'accent';
  size?: 'sm' | 'md';
  className?: string;
  type?: 'button' | 'submit';
  title?: string;
}) {
  const pad = size === 'sm' ? 'px-3 py-1.5 text-[11.5px]' : 'px-4 py-2 text-[12px]';
  const style: MotionStyle =
    variant === 'primary'
      ? {
          backgroundColor: 'var(--accent-solid)',
          color: 'var(--accent-ink)',
          border: '1px solid transparent',
          boxShadow: '0 6px 18px rgba(185, 166, 255, 0.22)',
        }
      : variant === 'accent'
        ? {
            backgroundColor: '#4ade80',
            color: '#052e16',
            border: '1px solid transparent',
            boxShadow: '0 6px 16px rgba(74, 222, 128, 0.22)',
          }
        : variant === 'danger'
          ? { backgroundColor: 'var(--sem-block-bg)', color: 'var(--sem-block-fg)', border: '1px solid var(--sem-block-border)' }
          : variant === 'ghost'
            ? { backgroundColor: 'transparent', color: 'var(--text-secondary)', border: '1px solid transparent' }
            : { backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-strong)' };

  return (
    <motion.button
      type={type}
      title={title}
      whileHover={disabled ? undefined : { y: -1 }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 520, damping: 34 }}
      onClick={onClick}
      disabled={disabled}
      style={style}
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full font-semibold whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${pad} ${className}`}
    >
      {children}
    </motion.button>
  );
}

export function PillInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`rounded-2xl px-3.5 py-2 text-[12px] outline-none transition-colors focus:ring-2 ${props.className ?? ''}`}
      style={{
        backgroundColor: 'var(--bg-inset)',
        border: '1px solid var(--border-subtle)',
        color: 'var(--text-primary)',
        ...props.style,
      }}
    />
  );
}

/**
 * Custom-styled Dropdown Select with generous right clearance (`pr-10`)
 * and a balanced chevron positioned cleanly 14px (`right-3.5`) from the border.
 */
export function PillSelect({ className = '', style, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const isFullWidth = className.includes('w-full');
  return (
    <div className={`relative inline-flex items-center ${isFullWidth ? 'w-full' : ''}`}>
      <select
        {...props}
        className={`appearance-none rounded-2xl pl-3.5 pr-10 py-2 text-[12px] font-mono-tabular outline-none transition-colors cursor-pointer ${className}`}
        style={{
          backgroundColor: 'var(--bg-inset)',
          border: '1px solid var(--border-strong)',
          color: 'var(--text-primary)',
          ...style,
        }}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 opacity-75"
        style={{ color: 'var(--text-secondary)' }}
      />
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-[20px] px-5 py-10 text-center"
      style={{ backgroundColor: 'var(--bg-inset)', border: '1px dashed var(--border-strong)' }}
    >
      <div
        className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl"
        style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
      >
        <BoundaryAlertIcon className="h-5 w-5" style={{ color: 'var(--accent)' }} />
      </div>
      <p className="text-[13.5px] font-semibold" style={{ color: 'var(--text-primary)' }}>
        {title}
      </p>
      <p className="mt-1 max-w-md text-[12px]" style={{ color: 'var(--text-secondary)' }}>
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message, onDismiss }: { message: string; onDismiss?: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      role="alert"
      className="flex items-start justify-between gap-3 rounded-2xl px-4 py-3 text-[12px]"
      style={{
        backgroundColor: 'var(--sem-block-bg)',
        border: '1px solid var(--sem-block-border)',
        color: 'var(--sem-block-fg)',
      }}
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="rounded-full p-1 cursor-pointer opacity-75 hover:opacity-100">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </motion.div>
  );
}

export function SideDrawer({
  open,
  title,
  subtitle,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        onClose();
      }}
      onPointerDown={(e) => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const r = dialog.getBoundingClientRect();
        pressedOutsideRef.current = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      }}
      onPointerUp={(e) => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const r = dialog.getBoundingClientRect();
        const releasedOutside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        if (pressedOutsideRef.current && releasedOutside) {
          dialog.close();
        }
      }}
      className="m-0 ml-auto h-dvh max-h-dvh w-full sm:max-w-[480px] bg-transparent p-2 sm:p-3 outline-none"
    >
      {open && (
        <motion.div
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: 'spring', stiffness: 460, damping: 36 }}
          className="flex h-full flex-col overflow-hidden rounded-[22px] sm:rounded-[24px]"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-strong)',
            boxShadow: '0 24px 64px rgba(0, 0, 0, 0.65)',
            color: 'var(--text-primary)',
          }}
        >
          <div
            className="flex items-center justify-between gap-2 px-4 py-3.5 sm:px-5 sm:py-4"
            style={{ borderBottom: '1px solid var(--border-subtle)' }}
          >
            <div className="min-w-0">
              <h1 id={titleId} className="truncate text-[14px] font-semibold">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-0.5 truncate text-[11.5px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
                  {subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full cursor-pointer transition-colors hover:bg-white/10"
              style={{ color: 'var(--text-secondary)', backgroundColor: 'var(--bg-inset)' }}
              aria-label="Close inspector"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 sm:p-5">{children}</div>
        </motion.div>
      )}
    </dialog>
  );
}

export function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  return `${Math.floor(diffSec / 3600)}h ago`;
}
