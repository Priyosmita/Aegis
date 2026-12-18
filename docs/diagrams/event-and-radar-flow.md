# Integrity Radar & Event Reconciliation Data Flow

```mermaid
flowchart LR
    subgraph Sources["Atlassian Event & Data Sources"]
        JE["Jira Product Triggers\n(updated:issue, created:issue,\ncreated:issuelink, deleted:issuelink)"]
        CE["Confluence Product Trigger (P1)\n(updated:page)"]
        SCH["Scheduled Reconciliation Trigger\n(Hourly / 5-min Demo Mode)"]
    end

    subgraph Ingestion["Event Ingestion & Deduplication"]
        DEDUP["Idempotency Check\n(KVS eventId + timestamp guard)"]
        FETCH["Live State Fetch (asApp)\nJira REST v3 / Confluence REST v2"]
    end

    subgraph GraphUpdate["Incremental Organizational Graph"]
        UPSERT["Upsert Nodes & Edges\n(Forge SQL + Provenance)"]
        REV["Reverse Dependency Lookup\n(Who depends on changed node?)"]
    end

    subgraph Reeval["Continuous Re-Evaluation"]
        AFFECTED["Identify Active Approvals\n& Governed Targets Affected"]
        POL["Re-evaluate Bound Policies\n(3-Valued Kleene Engine)"]
        STALE["Invalidate Stale Approvals\n(APPROVED -> STALE)"]
        FIND["Upsert Deduplicated Findings\n(OPEN / RESOLVED)"]
    end

    subgraph Outputs["Audit & Visibility"]
        LEDGER["Append to Evidence Ledger\n(Hash-Chained)"]
        UI["Integrity Radar Risk Inbox\n& Issue Panel Warning"]
    end

    JE --> DEDUP
    CE --> DEDUP
    SCH --> FETCH
    DEDUP --> FETCH
    FETCH --> UPSERT
    UPSERT --> REV
    REV --> AFFECTED
    AFFECTED --> POL
    POL --> STALE
    POL --> FIND
    STALE --> LEDGER
    FIND --> LEDGER
    FIND --> UI
    STALE --> UI
```
