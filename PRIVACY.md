# Privacy Policy — AEGIS Governance

**Last Updated:** December 22, 2026

AEGIS ("the App") is an Atlassian Forge application (**Runs on Atlassian**) providing organizational governance, counterfactual simulation, state-bound approvals, and audit logging for Jira, Confluence, and Rovo.

## 1. Data Residency & Zero External Egress
- **100% Atlassian-Hosted:** AEGIS runs entirely inside Atlassian's Forge cloud infrastructure (`nodejs24.x` + Forge Key-Value Store).
- **Zero External Servers:** AEGIS does **not** transmit, copy, sell, or store any customer data, Jira issues, Confluence pages, or personal information on any external third-party servers.
- **Inherited Residency:** All stored governance records inherit your Atlassian Cloud site's data residency and security controls automatically.

## 2. Data Accessed & Stored
To provide governance and execution safety inside your Atlassian Cloud site, AEGIS accesses the minimum required scopes (`read:jira-work`, `write:jira-work`, `read:jira-user`, `read:page:confluence`, `storage:app`) and stores the following strictly within your site's isolated Forge KVS (`cloudId`-scoped):
- Synced Jira issue metadata (keys, summaries, statuses, issue links, and assignees) for dependency graph construction and Butterfly simulation.
- Confluence page IDs, titles, and version numbers for linked policy drift detection.
- Governance policies, approval records, integrity findings, and SHA-256 hash-chained Evidence Ledger entries containing Atlassian `accountId` references for auditability and Separation of Duties enforcement.

## 3. Data Deletion & Retention
- Governance administrators can clear cached graph and governance state at any time from **AEGIS → Settings → Clear Cached State**.
- Uninstalling AEGIS from your Atlassian site removes app access immediately, and Atlassian Forge automatically purges associated app storage according to Atlassian's Forge storage retention lifecycle.

## 4. Security & Permissions
- Caller identity (`accountId` and `cloudId`) is derived exclusively from Atlassian Forge request context (`req.context`), never from client payloads.
- All Jira and Confluence API calls respect Atlassian user permissions.

## 5. Contact
For privacy inquiries, data deletion requests, or support, please open an issue at:
https://github.com/Priyosmita/Aegis/issues
