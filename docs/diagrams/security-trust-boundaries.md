# Security Trust Boundaries & Rogue-Agent Defense

```mermaid
flowchart TB
    subgraph UntrustedZone["Untrusted Input Zone"]
        LLM["LLM / Rovo Prompt & Tool Args"]
        CONTENT["Jira Descriptions / Comments /\nConfluence Pages (Prompt Injection Risk)"]
        CLIENT["Browser Custom UI Payloads"]
    end

    subgraph TrustBoundary["AEGIS Server-Side Trust Boundary (Forge Backend)"]
        CTX["1. Derive Identity Strictly from Forge Context\n(accountId, cloudId — NEVER client payload)"]
        ZOD["2. Strict Zod Schema Validation\n& Prompt-Data Delimiter Sanitization"]
        PERM["3. Caller Permission Verification\n(asUser() live visibility check & node redaction)"]
        DET["4. Deterministic Governance Core\n(Butterfly + 3-Valued Policy Engine — NO LLM Authority)"]
        SOD["5. Action/Evidence Fingerprint &\nSeparation-of-Duties Enforcement"]
        LEASE["6. KVS Execution Lease + Live Revalidation\n(TOCTOU & Replay Mitigation)"]
    end

    subgraph ProtectedTargets["Protected Atlassian Resources"]
        JIRA_WRITE["Jira Issue Transition\n(POST /rest/api/3/issue/{key}/transitions)"]
        SQL_STORE[("Installation-Isolated Forge SQL\n+ Hash-Chained Ledger")]
    end

    LLM --> ZOD
    CONTENT -. "Read as DATA ONLY\n(Never Executable Policy)" .-> ZOD
    CLIENT --> CTX
    CTX --> ZOD
    ZOD --> PERM
    PERM --> DET
    DET --> SOD
    SOD --> LEASE
    LEASE -->|"Only if ALLOW or\nValid Unexpired Unstale Approval"| JIRA_WRITE
    LEASE --> SQL_STORE
```
