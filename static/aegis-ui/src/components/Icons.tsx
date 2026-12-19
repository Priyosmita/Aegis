import React from 'react';

export interface GlyphProps {
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Bespoke AEGIS Architectural Brand Mark — 4-node interlocking geometric lattice
 * (Inspired by Image 2's geometric 4-cluster mark; replaces generic shield icons)
 */
export function AegisMark({ className = 'h-4 w-4', style }: GlyphProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <rect x="3.5" y="3.5" width="7" height="7" rx="2.4" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2.4" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2.4" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2.4" />
      <path d="M10.5 7h3M7 10.5v3M17 10.5v3M10.5 17h3" strokeWidth={1.5} opacity={0.7} />
    </svg>
  );
}

/**
 * Controlled Airlock Execution Boundary Glyph — replaces thunderbolt / Zap icons
 */
export function AirlockGateIcon({ className = 'h-4 w-4', style }: GlyphProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <path d="M7 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h2" />
      <path d="M17 4h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-2" />
      <line x1="12" y1="5" x2="12" y2="9" opacity={0.55} />
      <line x1="12" y1="15" x2="12" y2="19" opacity={0.55} />
      <path d="M7.5 12h8.5" />
      <path d="m13.5 9.5 2.5 2.5-2.5 2.5" />
    </svg>
  );
}

/**
 * Butterfly Counterfactual Bifurcation Glyph — 1 timeline splitting into live vs counterfactual branch
 * (Replaces generic AI Sparkles icons)
 */
export function BifurcateIcon({ className = 'h-4 w-4', style }: GlyphProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <circle cx="4.5" cy="12" r="2" />
      <circle cx="19" cy="6.5" r="2" />
      <circle cx="19" cy="17.5" r="2" />
      <path d="M6.5 12h3.5c2.2 0 3.3-5.5 7-5.5" />
      <path d="M10 12c2.2 0 3.3 5.5 7 5.5" strokeDasharray="2.2 2.2" />
    </svg>
  );
}

/**
 * Cryptographic Attested Seal Glyph — concentric precision ring + check
 * (Replaces ShieldCheck)
 */
export function AttestedSealIcon({ className = 'h-4 w-4', style }: GlyphProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <rect x="3.5" y="3.5" width="17" height="17" rx="5.5" />
      <path d="m8.75 12.25 2.25 2.25 4.5-4.75" />
    </svg>
  );
}

/**
 * Architectural Trust-Boundary Frame Glyph — corner brackets + indicator
 * (Replaces ShieldAlert)
 */
export function BoundaryAlertIcon({ className = 'h-4 w-4', style }: GlyphProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <path d="M8 3.5H5.5a2 2 0 0 0-2 2V8" />
      <path d="M16 3.5h2.5a2 2 0 0 1 2 2V8" />
      <path d="M8 20.5H5.5a2 2 0 0 1-2-2V16" />
      <path d="M16 20.5h2.5a2 2 0 0 0 2-2V16" />
      <line x1="12" y1="8.5" x2="12" y2="12.5" />
      <circle cx="12" cy="15.8" r="0.8" fill="currentColor" />
    </svg>
  );
}
