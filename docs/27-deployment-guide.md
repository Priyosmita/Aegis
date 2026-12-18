# 27 — Deployment, Environment & Release Runbook

> **Safety Rule:** During the planning phase, DO NOT execute `forge deploy`, `forge install`, or modify live site installations. This runbook governs execution once implementation is authorized.

## 1. Prerequisites Verification

```bash
# Run from /Users/rijuraj/Abyss/hackathon/aegis/aegis
pwd
node --version          # Expected: >= 22.x (current: v24.15.0)
npx @forge/cli --version # Or global `forge --version`
```

If not logged in, run `forge login` interactively in your own terminal using an Atlassian API token created at `https://id.atlassian.com/manage/api-tokens` (never paste tokens into chat or repo files).

## 2. Standard Build, Lint & Deploy Cycle

```bash
# 1. Typecheck & run full test suite
npm run typecheck
npm run test

# 2. Build Custom UI bundle (static/aegis-ui/dist)
npm run build:ui

# 3. Validate manifest & Forge compliance (ALWAYS before deploy!)
npx @forge/cli lint

# 4. Deploy to target environment (e.g., dev-1, dev-2, or development)
npx @forge/cli deploy --non-interactive -e development
```

> **Never** deploy with `--no-verify` to production/staging or to hide lint errors.

## 3. Installing & Upgrading on a Jira / Confluence Site

- **Fresh Install:**
  ```bash
  npx @forge/cli install --non-interactive --site <your-site>.atlassian.net --product jira -e development
  ```
- **Scope / Permission Upgrade (MANDATORY whenever `permissions.scopes` changes in `manifest.yml`):**
  ```bash
  npx @forge/cli deploy --non-interactive -e development
  npx @forge/cli install --non-interactive --upgrade --site <your-site>.atlassian.net --product jira -e development
  ```
- **Optional P1 Confluence Cross-Product Enablement:**
  ```bash
  npx @forge/cli install --non-interactive --upgrade --site <your-site>.atlassian.net --product confluence -e development
  ```

## 4. Local Development with `forge tunnel`

- Run `forge tunnel` in your own interactive terminal alongside Vite dev server (configured via `tunnel.port` in `manifest.yml` for live Custom UI HMR).
- Remember: **code changes** hot-reload through the tunnel, whereas **`manifest.yml` changes** require `forge deploy` + restarting `forge tunnel`.

## 5. Logs & Verification After Deploy

```bash
npx @forge/cli logs -e development --since 15m -n 100
```

Verify post-deploy smoke checklist:
1. Jira Global Page (`AEGIS`) loads with zero console/CSP errors in both Light and Dark themes.
2. Jira Issue Panel (`AEGIS`) loads on a real Jira issue and displays live status.
3. Forge SQL migrations succeeded cleanly (`forge logs` confirms migration table initialized).
4. Updating a Jira issue fires `aegis-jira-trigger` within expected async window (`forge logs`).

## 6. Distribution & Judge Installation Link (Codegeist Submission)

- Promote verified build to `production` environment (`npx @forge/cli deploy --non-interactive -e production`) owned by the Designated Release Owner.
- Generate Forge sharing/installation link via Developer Console (or Marketplace private listing if targeting Best Marketplace Published App) and verify fresh-site install on a clean test Jira site before Devpost submission!
