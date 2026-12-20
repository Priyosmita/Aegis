// Jira REST API v3 Adapter using @forge/api asUser() / asApp().
// Implements JiraGateway port with safe error handling and statusCategory normalization.

import api, { route } from '@forge/api';
import type { JiraGateway, JiraTransitionResult } from '../../domain/ports';
import type { GraphEdge, GraphNode, StatusCategory } from '../../shared/types';

function normalizeStatusCategory(key?: string): StatusCategory {
  if (key === 'done') return 'done';
  if (key === 'indeterminate') return 'indeterminate';
  return 'new';
}

export class ForgeJiraGateway implements JiraGateway {
  constructor(private readonly cloudId: string) {}

  async listProjects(): Promise<Array<{ key: string; name: string }>> {
    const res = await api.asUser().requestJira(route`/rest/api/3/project/search?maxResults=50`);
    if (!res.ok) {
      throw new Error(`JIRA_API_ERROR: project/search failed with status ${res.status}`);
    }
    const data = (await res.json()) as {
      values?: Array<{ key?: string; name?: string }>;
    };
    return (data.values ?? [])
      .filter((p): p is { key: string; name: string } => Boolean(p.key))
      .map((p) => ({ key: p.key, name: p.name ?? p.key }));
  }

  async fetchIssueStatus(issueKey: string, asSystem = false) {
    const client = asSystem ? api.asApp() : api.asUser();
    const res = await client.requestJira(route`/rest/api/3/issue/${issueKey}?fields=status,updated`);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      id?: string;
      fields?: {
        status?: { name?: string; statusCategory?: { key?: string } };
        updated?: string;
      };
    };
    const status = data.fields?.status;
    if (!status?.name) return null;
    return {
      statusName: status.name,
      statusCategory: normalizeStatusCategory(status.statusCategory?.key),
      updatedAt: data.fields?.updated ?? new Date().toISOString(),
      version: data.fields?.updated,
    };
  }

  async fetchIssueSubgraph(
    issueKey: string,
    asSystem = false
  ): Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }> {
    const cleanKey = issueKey.replace(/[^A-Za-z0-9_-]/g, '');
    if (!cleanKey) return { nodes: [], edges: [] };
    const client = asSystem ? api.asApp() : api.asUser();
    const res = await client.requestJira(
      route`/rest/api/3/issue/${cleanKey}?fields=summary,status,issuetype,priority,assignee,labels,issuelinks,project,updated`
    );
    if (!res.ok) return { nodes: [], edges: [] };
    const issue = (await res.json()) as {
      id: string;
      key: string;
      fields: {
        summary?: string;
        status?: { name?: string; statusCategory?: { key?: string } };
        issuetype?: { name?: string };
        priority?: { name?: string };
        assignee?: { accountId?: string; displayName?: string } | null;
        labels?: string[];
        project?: { key?: string };
        updated?: string;
        issuelinks?: Array<{
          id: string;
          type?: { name?: string };
          inwardIssue?: { id: string; key: string; fields?: { summary?: string; status?: { name?: string; statusCategory?: { key?: string } } } };
          outwardIssue?: { id: string; key: string; fields?: { summary?: string; status?: { name?: string; statusCategory?: { key?: string } } } };
        }>;
      };
    };

    const nowIso = new Date().toISOString();
    const f = issue.fields;
    const nodes: GraphNode[] = [
      {
        id: `node-${issue.key.toLowerCase()}`,
        cloudId: this.cloudId,
        nodeType: f.issuetype?.name?.toLowerCase() === 'epic' ? 'EPIC' : 'WORK_ITEM',
        externalKey: issue.key,
        title: f.summary ?? issue.key,
        projectKey: f.project?.key ?? issue.key.split('-')[0],
        statusName: f.status?.name,
        statusCategory: normalizeStatusCategory(f.status?.statusCategory?.key),
        issueType: f.issuetype?.name,
        priority: f.priority?.name,
        assigneeAccountId: f.assignee?.accountId,
        assigneeDisplayName: f.assignee?.displayName,
        labels: f.labels ?? [],
        metadata: { jiraId: issue.id },
        provenance: {
          source: 'JIRA_REST_V3',
          sourceId: issue.id,
          sourceVersion: f.updated,
          fetchedAt: nowIso,
          status: 'VERIFIED',
          confidence: 1,
        },
        updatedAt: f.updated ?? nowIso,
      },
    ];
    const edges: GraphEdge[] = [];

    for (const link of f.issuelinks ?? []) {
      const typeName = link.type?.name?.toLowerCase() ?? '';
      const edgeType = typeName.includes('block') ? 'BLOCKS' : 'DEPENDS_ON';
      const linked = link.outwardIssue ?? link.inwardIssue;
      if (!linked) continue;
      const linkedId = `node-${linked.key.toLowerCase()}`;
      if (!nodes.some((n) => n.id === linkedId)) {
        nodes.push({
          id: linkedId,
          cloudId: this.cloudId,
          nodeType: 'WORK_ITEM',
          externalKey: linked.key,
          title: linked.fields?.summary ?? linked.key,
          projectKey: linked.key.split('-')[0],
          statusName: linked.fields?.status?.name,
          statusCategory: normalizeStatusCategory(linked.fields?.status?.statusCategory?.key),
          labels: [],
          metadata: { jiraId: linked.id },
          provenance: { source: 'JIRA_REST_V3', sourceId: linked.id, fetchedAt: nowIso, status: 'VERIFIED', confidence: 1 },
          updatedAt: nowIso,
        });
      }
      edges.push({
        id: `edge-${link.id}-${link.outwardIssue ? 'out' : 'in'}`,
        cloudId: this.cloudId,
        sourceId: link.outwardIssue ? `node-${issue.key.toLowerCase()}` : linkedId,
        targetId: link.outwardIssue ? linkedId : `node-${issue.key.toLowerCase()}`,
        edgeType,
        metadata: { linkType: link.type?.name },
        provenance: { source: 'JIRA_REST_V3', sourceId: link.id, fetchedAt: nowIso, status: 'VERIFIED', confidence: 1 },
        updatedAt: nowIso,
      });
    }
    return { nodes, edges };
  }

  async searchProjectIssues(
    projectKeys: string[],
    asSystem = false
  ): Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }> {
    if (projectKeys.length === 0) return { nodes: [], edges: [] };
    const client = asSystem ? api.asApp() : api.asUser();
    const jql = `project in (${projectKeys.map((k) => `"${k.replace(/[^A-Za-z0-9_-]/g, '')}"`).join(',')}) ORDER BY updated DESC`;
    const res = await client.requestJira(route`/rest/api/3/search/jql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jql,
        maxResults: 100,
        fields: ['summary', 'status', 'issuetype', 'priority', 'assignee', 'labels', 'issuelinks', 'project', 'updated'],
      }),
    });
    if (!res.ok) {
      throw new Error(`JIRA_API_ERROR: search/jql failed with status ${res.status}`);
    }
    const data = (await res.json()) as {
      issues?: Array<{
        id: string;
        key: string;
        fields: {
          summary?: string;
          status?: { name?: string; statusCategory?: { key?: string } };
          issuetype?: { name?: string };
          priority?: { name?: string };
          assignee?: { accountId?: string; displayName?: string } | null;
          labels?: string[];
          project?: { key?: string };
          updated?: string;
          issuelinks?: Array<{
            id: string;
            type?: { name?: string; inward?: string; outward?: string };
            inwardIssue?: { id: string; key: string };
            outwardIssue?: { id: string; key: string };
          }>;
        };
      }>;
    };

    const nowIso = new Date().toISOString();
    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];
    const edgeSeen = new Set<string>();

    for (const issue of data.issues ?? []) {
      const f = issue.fields;
      nodes.push({
        id: `node-${issue.key.toLowerCase()}`,
        cloudId: this.cloudId,
        nodeType: f.issuetype?.name?.toLowerCase() === 'epic' ? 'EPIC' : 'WORK_ITEM',
        externalKey: issue.key,
        title: f.summary ?? issue.key,
        projectKey: f.project?.key,
        statusName: f.status?.name,
        statusCategory: normalizeStatusCategory(f.status?.statusCategory?.key),
        issueType: f.issuetype?.name,
        priority: f.priority?.name,
        assigneeAccountId: f.assignee?.accountId,
        assigneeDisplayName: f.assignee?.displayName,
        labels: f.labels ?? [],
        metadata: { jiraId: issue.id },
        provenance: {
          source: 'JIRA_REST_V3',
          sourceId: issue.id,
          sourceVersion: f.updated,
          fetchedAt: nowIso,
          status: 'VERIFIED',
          confidence: 1,
        },
        updatedAt: f.updated ?? nowIso,
      });

      for (const link of f.issuelinks ?? []) {
        const typeName = link.type?.name?.toLowerCase() ?? '';
        const edgeType = typeName.includes('block') ? 'BLOCKS' : 'DEPENDS_ON';
        if (link.outwardIssue) {
          const id = `edge-${link.id}-out`;
          if (!edgeSeen.has(id)) {
            edgeSeen.add(id);
            edges.push({
              id,
              cloudId: this.cloudId,
              sourceId: `node-${issue.key.toLowerCase()}`,
              targetId: `node-${link.outwardIssue.key.toLowerCase()}`,
              edgeType,
              metadata: { linkType: link.type?.name },
              provenance: { source: 'JIRA_REST_V3', sourceId: link.id, fetchedAt: nowIso, status: 'VERIFIED', confidence: 1 },
              updatedAt: nowIso,
            });
          }
        }
      }
    }

    return { nodes, edges };
  }

  async transitionIssue(issueKey: string, targetTransitionName: string): Promise<JiraTransitionResult> {
    const listRes = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/transitions`);
    if (!listRes.ok) {
      return { ok: false, error: `Failed to fetch transitions (${listRes.status})` };
    }
    const listData = (await listRes.json()) as {
      transitions?: Array<{ id: string; name: string; to?: { name?: string; statusCategory?: { key?: string } } }>;
    };
    const needle = targetTransitionName.trim().toLowerCase();
    const match = (listData.transitions ?? []).find(
      (t) => t.name.toLowerCase() === needle || t.to?.name?.toLowerCase() === needle
    );
    if (!match) {
      return { ok: false, error: `Transition "${targetTransitionName}" not available on ${issueKey}` };
    }

    const postRes = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/transitions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transition: { id: match.id } }),
    });
    if (!postRes.ok) {
      return { ok: false, error: `Transition POST failed (${postRes.status})` };
    }
    return {
      ok: true,
      transitionId: match.id,
      statusName: match.to?.name ?? match.name,
      statusCategory: normalizeStatusCategory(match.to?.statusCategory?.key),
    };
  }
}
