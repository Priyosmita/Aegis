# ADR-003: Custom UI Stack — Vite + React + TypeScript + Tailwind CSS

- **Status:** Accepted
- **Date:** 2026-12-18
- **Owners:** Dev 2

## Context

The existing repository was scaffolded from the legacy Forge `jira-issue-panel-custom-ui` template using Create React App (`react-scripts@5.0.1`) and React 16 (`static/hello-world/`). CRA is unmaintained, slow, lacks modern TypeScript/Tailwind ergonomics, and already triggered an `ERESOLVE` peer dependency conflict between `react-scripts@5.0.1` (`typescript@^3.2.1 || ^4`) and `@forge/bridge@7.5.1-next.6` (`typescript@>=5.0.0`).

AEGIS requires a high-density, Linear-inspired enterprise console with interactive dependency graphs (`@xyflow/react`), smooth micro-interactions (`motion`), structured tables, dark/light Atlassian theme synchronization (`view.theme.enable()`), and two embedded Forge surfaces (`jira:globalPage` and `jira:issuePanel`).

## Decision

1. Replace the `static/hello-world/` CRA app with a single, clean Vite + React 18/19 + TypeScript + Tailwind CSS frontend bundle at `static/aegis-ui/` (updating `manifest.yml` resource `main.path` to `static/aegis-ui/dist` only when implementation begins).
2. Configure Vite with `base: './'` (mandatory for Forge Custom UI relative iframe asset resolution under Atlassian's CDN paths).
3. Use a single built bundle served to both `jira:globalPage` and `jira:issuePanel` (and optionally `confluence:globalPage` in P1), inspecting `await view.getContext()` (`context.moduleKey`) at mount time to render either the full enterprise shell (`GlobalApp`) or the focused `IssuePanelApp`.
4. Call `await view.theme.enable()` before initial React render to sync with Jira's `data-color-mode` (`light` / `dark`) and map CSS custom properties cleanly to Atlassian Design System tokens where compatible.
5. Use `@tanstack/react-query` for resolver caching/invalidation, `@xyflow/react` for Organizational Graph and Butterfly visualizations, `zod` for client-side response validation, `lucide-react` for iconography, and `motion` for restrained, purposeful transitions.
6. Respect Forge Custom UI CSP constraints: no inline `<script>` tags, no external CDN font/script loads (bundle fonts/icons locally or use system/Atlassian UI font stack), no `eval()`.

## Alternatives Considered

- **Atlassian UI Kit (`@forge/react`):** Cannot render interactive node-edge dependency graphs (`@xyflow/react`), counterfactual visual diffs, or custom high-density enterprise layouts. **Rejected.**
- **Separate Vite apps for Global Page vs Issue Panel:** Doubles build time, duplicates shared design components, complicates manifest resources. **Rejected** (code-splitting via `React.lazy` inside one Vite bundle gives fast Issue Panel load times without duplicate projects).
- **Next.js:** Unsuitable for static Forge Custom UI iframe bundles; adds SSR runtime assumptions incompatible with Forge static resources. **Rejected.**

## Consequences

- **Positive:** Eliminates CRA peer conflicts permanently; sub-second HMR locally; single component library shared across Global Page and Issue Panel; full TypeScript sharing with `src/shared/`.
- **Negative:** Requires explicit Forge CSP compliance (check `permissions.content.styles: ['unsafe-inline']` if Tailwind/Motion injects runtime styles — verify with `forge lint`).
