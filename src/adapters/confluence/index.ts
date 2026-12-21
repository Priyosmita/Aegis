// Real Confluence REST API v2 Adapter using @forge/api asUser() with asApp() fallback.
// Surfaces exact HTTP status codes on failure so cross-product install/scope issues are clear.

import api, { route } from '@forge/api';
import type { ConfluenceGateway, ConfluencePageInfo } from '../../domain/ports';

export class ForgeConfluenceGateway implements ConfluenceGateway {
  async fetchPage(pageId: string): Promise<ConfluencePageInfo | null> {
    const cleanId = pageId.trim();
    if (!/^\d+$/.test(cleanId)) {
      throw new Error(`Invalid Confluence Page ID "${cleanId}". Expected a numeric ID (e.g. 4489217).`);
    }

    let res = await api.asUser().requestConfluence(route`/wiki/api/v2/pages/${cleanId}`);
    if (res.status === 401 || res.status === 403) {
      res = await api.asApp().requestConfluence(route`/wiki/api/v2/pages/${cleanId}`);
    }

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(
        `Confluence REST v2 returned HTTP ${res.status} for page ${cleanId}. ` +
          (res.status === 401 || res.status === 403
            ? 'Ensure the app is installed/upgraded on Confluence (npx @forge/cli install -p confluence -e development).'
            : body.slice(0, 140))
      );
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
