// Real Confluence REST API v2 Adapter using @forge/api asUser().
// Implements ConfluenceGateway port — fetches actual live page title & version number.

import api, { route } from '@forge/api';
import type { ConfluenceGateway, ConfluencePageInfo } from '../../domain/ports';

export class ForgeConfluenceGateway implements ConfluenceGateway {
  async fetchPage(pageId: string): Promise<ConfluencePageInfo | null> {
    const cleanId = pageId.trim();
    if (!/^\d+$/.test(cleanId)) {
      return null;
    }
    const res = await api.asUser().requestConfluence(route`/wiki/api/v2/pages/${cleanId}`);
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as {
      id?: string;
      title?: string;
      status?: string;
      version?: { number?: number };
    };
    if (!data.id) return null;
    return {
      id: data.id,
      title: data.title ?? `Page ${data.id}`,
      version: data.version?.number ?? 1,
      status: data.status,
    };
  }
}
