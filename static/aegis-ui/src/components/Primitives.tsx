import React, { useState } from 'react';
import { Check, Copy, AlertTriangle, ShieldAlert, ShieldCheck, Clock, Lock, X } from 'lucide-react';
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
      className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[11px] font-semibold tracking-wide font-mono-tabular"
      style={{ color: s.fg, backgroundColor: s.bg, border: `1px solid ${s.border}` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: s.fg }} />
      {verdict}
    </span>
  );
}

export function StatusPill({ status }: { status: ActionRequestStatus | ApprovalDecision | string }) {
  const mapped =
    status === 'APPROVED' || status === 'CONSUMED' || status === 'PUBLISHED' || status === 'RESOLVED' || status === 'ACTIVE'
      ? 'ALLOW'
      : status === 'PENDING_APPROVAL' || status === 'PENDING' || status === 'STALE' || status === 'DRAFT' || status === 'ACKNOWLEDGED'
        ? 'REVIEW'
        : status === 'BLOCKED' || status === 'REJECTED' || status === 'FAILED' || status === 'OPEN' || status === 'PAUSED'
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
      className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[11px] font-medium font-mono-tabular"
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
      className="inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold font-mono-tabular"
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
      className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[11px] font-mono-tabular transition-colors cursor-pointer"
      style={{
        backgroundColor: drifted ? 'var(--sem-block-bg)' : 'var(--bg-surface)',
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
  const Icon = status === 'VERIFIED' ? ShieldCheck : status === 'RESTRICTED' ? Lock : status === 'STALE' ? Clock : AlertTriangle;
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
      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-mono-tabular"
      style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', color: fg }}
    >
      <Icon className="h-3 w-3" />
      <span>{status}</span>
      {source === 'DEMO_SYNTHETIC' && (
        <span className="ml-1 opacity-75" style={{ color: 'var(--text-muted)' }}>
          · SYNTHETIC
        </span>
      )}
    </span>
  );
}

export function CoverageTierBadge({ tier }: { tier: GovernanceTier }) {
  const map: Record<GovernanceTier, { fg: string; bg: string; border: string }> = {
    PREVENTIVE: { fg: 'var(--sem-allow-fg)', bg: 'var(--sem-allow-bg)', border: 'var(--sem-allow-border)' },
    DETECTIVE: { fg: 'var(--accent)', bg: 'var(--accent-bg)', border: 'var(--border-strong)' },
    ADVISORY: { fg: 'var(--sem-review-fg)', bg: 'var(--sem-review-bg)', border: 'var(--sem-review-border)' },
    UNSUPPORTED: { fg: 'var(--sem-unknown-fg)', bg: 'var(--sem-unknown-bg)', border: 'var(--sem-unknown-border)' },
  };
  const c = map[tier];
  return (
    <span
      className="inline-flex items-center rounded px-2 py-0.5 text-[10.5px] font-semibold font-mono-tabular tracking-wide"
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
    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold font-mono-tabular" style={{ color: map[severity] }}>
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: map[severity] }} />
      {severity}
    </span>
  );
}

export function SectionCard({
  title,
  subtitle,
  actions,
  children,
  className = '',
}: {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-md ${className}`}
      style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
    >
      {(title || actions) && (
        <div
          className="flex items-center justify-between gap-3 px-4 py-3"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          <div>
            {title && (
              <h3 className="text-[12.5px] font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="mt-0.5 text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                {subtitle}
              </p>
            )}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className="p-4">{children}</div>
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
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
  className?: string;
  type?: 'button' | 'submit';
}) {
  const pad = size === 'sm' ? 'px-2.5 py-1 text-[11.5px]' : 'px-3 py-1.5 text-[12px]';
  const style: React.CSSProperties =
    variant === 'primary'
      ? { backgroundColor: 'var(--text-primary)', color: 'var(--bg-canvas)', border: '1px solid var(--text-primary)' }
      : variant === 'danger'
        ? { backgroundColor: 'var(--sem-block-bg)', color: 'var(--sem-block-fg)', border: '1px solid var(--sem-block-border)' }
        : variant === 'ghost'
          ? { backgroundColor: 'transparent', color: 'var(--text-secondary)', border: '1px solid transparent' }
          : { backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', border: '1px solid var(--border-strong)' };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={style}
      className={`inline-flex items-center justify-center gap-1.5 rounded font-medium transition-opacity cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 ${pad} ${className}`}
    >
      {children}
    </button>
  );
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-md px-6 py-10 text-center"
      style={{ backgroundColor: 'var(--bg-surface)', border: '1px dashed var(--border-subtle)' }}
    >
      <ShieldAlert className="mb-2 h-6 w-6" style={{ color: 'var(--text-muted)' }} />
      <p className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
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
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-md px-3.5 py-2.5 text-[12px]"
      style={{
        backgroundColor: 'var(--sem-block-bg)',
        border: '1px solid var(--sem-block-border)',
        color: 'var(--sem-block-fg)',
      }}
    >
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="cursor-pointer opacity-75 hover:opacity-100">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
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
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end" style={{ backgroundColor: 'rgba(0,0,0,0.45)' }}>
      <div
        className="flex h-full w-full max-w-[460px] flex-col overflow-hidden"
        style={{ backgroundColor: 'var(--bg-elevated)', borderLeft: '1px solid var(--border-strong)' }}
      >
        <div
          className="flex items-center justify-between px-4 py-3"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          <div>
            <h3 className="text-[13.5px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              {title}
            </h3>
            {subtitle && (
              <p className="text-[11.5px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Close drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}

export function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  return `${Math.floor(diffSec / 3600)}h ago`;
}
