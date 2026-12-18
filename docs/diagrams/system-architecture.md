# System Architecture Diagram

```mermaid
flowchart TB
    subgraph AtlassianUI["Atlassian Cloud Surfaces"]
        JGP["Jira Global Page (Custom UI)"]
        JIP["Jira Issue Panel (Custom UI)"]
        RC["Rovo Chat / Rovo Studio"]
        MCP["External MCP Clients (Authorized)"]
        JW["Jira Workflows (P1 Validator)"]
    end

    subgraph ForgeEdge["Forge App Boundary (Node.js 26.x, arm64)"]
        subgraph AdaptersIn["Inbound Adapters (src/adapters/)"]
            RES["Forge UI Resolvers (25s)"]
            ROVO["Rovo Actions & rovo:mcp (55s)"]
            TRIG["Product Triggers (avi:jira:*, avi:confluence:*)"]
            SCHED["Scheduled Reconciliation Trigger"]
            VAL["P1 Workflow Validator Function"]
        end

        subgraph AppLayer["Application Orchestration (src/application/)"]
            GW["Action Gateway"]
            RADAR["Integrity Radar"]
            APPR["Approval Service"]
            LEDGER["Evidence Ledger Service"]
            SYNC["Graph Sync Service"]
            AUTHZ["Permission & Redaction Guard"]
        end

        subgraph DomainCore["Pure Deterministic Core (src/domain/ — Zero Forge I/O)"]
            GRAPH["Organizational Graph Engine"]
            BFLY["Butterfly Counterfactual Engine"]
            POL["3-Valued Policy Engine (Kleene)"]
            REM["Remediation Planner"]
            CRYPTO["Canonical JSON & SHA-256 Fingerprints"]
        end

        subgraph AdaptersOut["Outbound Adapters (src/adapters/)"]
            JIRA["Jira REST v3 Adapter (asUser / asApp)"]
            CONF["Confluence REST v2 Adapter"]
            TWG["Teamwork Graph Optional Enrichment"]
            SQL["Forge SQL Repositories"]
            KVS["Forge KVS Locks & Idempotency"]
        end
    end

    subgraph AtlassianPlatform["Atlassian Platform Services"]
        JAPI["Jira Cloud REST API v3"]
        CAPI["Confluence Cloud REST API v2"]
        TWGAPI["Teamwork Graph API (Preview)"]
        FSQL[("Forge SQL (Per-Install)")]
        FKVS[("Forge KVS (Per-Install)")]
    end

    JGP --> RES
    JIP --> RES
    RC --> ROVO
    MCP --> ROVO
    JW --> VAL

    RES --> AUTHZ
    ROVO --> AUTHZ
    AUTHZ --> GW
    AUTHZ --> APPR
    AUTHZ --> LEDGER
    TRIG --> SYNC
    SCHED --> SYNC
    SYNC --> RADAR
    VAL --> GW

    GW --> BFLY
    GW --> POL
    GW --> REM
    GW --> CRYPTO
    GW --> APPR
    GW --> LEDGER
    RADAR --> GRAPH
    RADAR --> POL
    RADAR --> APPR
    RADAR --> LEDGER
    BFLY --> GRAPH

    GW --> JIRA
    SYNC --> JIRA
    SYNC --> CONF
    SYNC -.-> TWG
    AUTHZ --> JIRA
    GW --> KVS
    APPR --> SQL
    LEDGER --> SQL
    GRAPH --> SQL
    RADAR --> SQL

    JIRA --> JAPI
    CONF --> CAPI
    TWG -.-> TWGAPI
    SQL --> FSQL
    KVS --> FKVS
```
