# 23 — Design System Specification

> **Aesthetic North Star:** Linear.app + modern infrastructure observability consoles (Datadog/Vercel/Stripe Workbench). Calm, crisp, monochromatic, high-density, zero visual fluff.

## 1. Visual Philosophy & Strict Anti-Patterns

- **DO:** Monochromatic neutral surfaces (`zinc`/`slate` scales harmonized with Atlassian `data-color-mode`), hairline `1px` borders, tight deliberate typography (`Inter` / system UI + `JetBrains Mono` / tabular monospace for keys, hashes, timestamps, fingerprints), high information density without clutter, restrained semantic color strictly reserved for governance truth (`ALLOW`, `REVIEW`, `BLOCK`, `STALE`, `UNKNOWN`).
- **STRICTLY AVOID:** Decorative purple/neon gradients, glassmorphism blur cards, generic AI sparkles/illustrations, oversized rounded-2xl marketing cards, redundant badges, or verbose filler copy.

## 2. Color & Token System (Light & Dark Modes)

At startup, `main.tsx` calls `await view.theme.enable()` (`@forge/bridge`), syncing Atlassian's `data-color-mode` (`light` | `dark`) on `<html>`. Tailwind CSS variables map cleanly to both modes:

| Token | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#FFFFFF` | `#0E0F12` | Primary workspace canvas |
| `--bg-surface` | `#F7F8F9` | `#15171C` | Sidebar, side inspector, code/fingerprint blocks |
| `--bg-elevated` | `#FFFFFF` | `#1C1F26` | Modals, popovers, active cards |
| `--border-subtle` | `#E4E6EB` | `#262A33` | Hairline `1px` structural dividers |
| `--border-strong` | `#C8CDD6` | `#383E4C` | Focused inputs, active table rows |
| `--text-primary` | `#111318` | `#F2F4F8` | Headings, issue keys, primary data |
| `--text-secondary` | `#525866` | `#9CA3AF` | Metadata labels, table headers |
| `--text-muted` | `#868C98` | `#6B7280` | Timestamps, secondary provenance |
| `--sem-allow` | `#15803D` / `#DCFCE7` | `#4ADE80` / `#052E16` | `ALLOW`, `TRUE`, `VERIFIED`, `CONSUMED` |
| `--sem-review` | `#B45309` / `#FEF3C7` | `#FBBF24` / `#422006` | `REVIEW`, `PENDING_APPROVAL`, `STALE` |
| `--sem-block` | `#B91C1C` / `#FEE2E2` | `#F87171` / `#450A0A` | `BLOCK`, `FALSE`, `CRITICAL`, `REJECTED` |
| `--sem-unknown` | `#475569` / `#F1F5F9` | `#94A3B8` / `#1E293B` | `UNKNOWN`, `RESTRICTED`, `MISSING` |
| `--sem-accent` | `#1D4ED8` | `#60A5FA` | Primary focus rings, active nav indicator, links |

## 3. Typography & Density Scale

- **UI Font:** `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` (zero external Google Fonts CDN calls to comply cleanly with Forge Custom UI CSP!).
- **Monospace Font:** `"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace` (`font-variant-numeric: tabular-nums`) for Jira keys (`REL-101`), fingerprints (`sha256:8f3a...`), policy IDs (`SEC-001`), timestamps, and risk scores.
- **Type Scale:** Page Title `18px / 600`, Section Header `13px / 600 uppercase tracking-wider text-secondary`, Body/Table Cell `13px / 400`, Micro/Meta `11.5px / 500`.
- **Spacing Unit:** `4px` base grid; table row height `36px` (compact) or `44px` (default); card padding `16px`; border radius `6px` (`rounded-md`) for panels, `4px` (`rounded`) for buttons/tags.

## 4. Core Component System (`static/aegis-ui/src/components/`)

| Component | Behavior & Standards |
| :--- | :--- |
| `<VerdictPill />` | Renders `ALLOW`, `REVIEW`, `BLOCK`, `STALE`, `UNKNOWN` with subtle 1px semantic border + dot indicator (never loud solid neon). |
| `<FingerprintChip />` | Monospace truncated SHA-256 (`8f3a…9c12`) with one-click copy and tooltip showing full canonical fingerprint + verified/drifted state. |
| `<ProvenanceBadge />` | Compact inline indicator: `VERIFIED • 12s ago`, `STALE`, `RESTRICTED`, or `SYNTHETIC DEMO`. |
| `<CoverageTierBadge />` | Explicitly labels `PREVENTIVE`, `DETECTIVE`, `ADVISORY`, or `UNSUPPORTED`. |
| `<DataTable />` | Dense, sortable, keyboard-navigable table with sticky header, right-aligned tabular numbers, and slide-over detail drawer. |
| `<GraphCanvas />` | `@xyflow/react` custom monochromatic nodes displaying `externalKey`, `statusCategory` dot, `projectKey` tag, and animated directional dashed edges for violated/impacted paths. |
| `<StateStates />` | Unified `<LoadingSkeleton />`, `<EmptyState />`, `<ErrorBanner />` (with `correlationId`), and `<PermissionDeniedState />` across all 11 views. |

## 5. Motion & Accessibility Standards

- **Motion (`motion`):** Subtle `150ms–200ms` ease-out transitions for drawer slides, verdict state flips (`APPROVED → STALE`), and Butterfly before/after highlight pulses. Respect `prefers-reduced-motion`.
- **Accessibility:** WCAG AA (`>= 4.5:1`) contrast in both Light and Dark themes; visible `2px` focus rings; keyboard shortcuts (`g` + key navigation, `Cmd/Ctrl+K` quick jump to issue/view, `Esc` closes drawer); ARIA roles on tables, tabs, and live verdict regions.
