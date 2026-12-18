# Developer Ownership & Parallel Execution Map

```mermaid
flowchart LR
    subgraph Shared["Shared Contract Layer (Day 1 Hour 0-4 — Joint Sign-Off)"]
        SH1["src/shared/schemas/* (Zod)"]
        SH2["src/shared/types/* (TS)"]
        SH3["src/shared/fixtures/* (Fintech Demo)"]
        SH4["manifest.yml (Coordinated PRs)"]
    end

    subgraph Dev1["Dev 1: Core Intelligence, Security & Rovo"]
        D1A["src/domain/graph/"]
        D1B["src/domain/butterfly/"]
        D1C["src/domain/policy/"]
        D1D["src/domain/remediation/"]
        D1E["src/domain/crypto/"]
        D1F["src/application/action-gateway/\napproval-service/ integrity-radar/\nledger-service/"]
        D1G["src/adapters/storage-sql/\nstorage-kvs/ rovo/ triggers/"]
    end

    subgraph Dev2["Dev 2: Experience, Adapters & Demo Ops"]
        D2A["src/adapters/jira/\nconfluence/ teamwork-graph/"]
        D2B["src/adapters/resolvers/ (UI wiring)"]
        D2C["static/aegis-ui/ (Vite + React + Tailwind)"]
        D2D["Overview, Radar, Graph, Simulation Lab"]
        D2E["Policy Studio, Gateway, Approval Center"]
        D2F["Evidence Ledger, Agents, Coverage, Issue Panel"]
        D2G["Demo Seed Tooling & Demo Video"]
    end

    Shared --> Dev1
    Shared --> Dev2
    D2A --> D1F
    D1F --> D2B
    D2B --> D2C
```
