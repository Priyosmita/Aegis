// Forge KVS Repository Adapter (uses @forge/kvs).
// Includes warm-container read caching (invalidated on write) to minimize KVS read quota usage.

import { kvs } from '@forge/kvs';
import { buildEmptyAegisState, type AegisRepository, type AegisStoreState } from '../../domain/ports';

const stateKey = (cloudId: string) => `aegis:state:${cloudId}`;
const CACHE_TTL_MS = 15_000;

const warmStateCache = new Map<string, { state: AegisStoreState; expiresAt: number }>();

export class ForgeKvsRepository implements AegisRepository {
  async loadState(cloudId: string): Promise<AegisStoreState> {
    const cached = warmStateCache.get(cloudId);
    if (cached && cached.expiresAt > Date.now()) {
      return structuredClone(cached.state);
    }

    const saved = (await kvs.get(stateKey(cloudId))) as AegisStoreState | undefined;
    if (saved && !saved.demoMode) {
      warmStateCache.set(cloudId, { state: structuredClone(saved), expiresAt: Date.now() + CACHE_TTL_MS });
      return saved;
    }

    const empty = buildEmptyAegisState(cloudId);
    await this.saveState(cloudId, empty);
    return empty;
  }

  async saveState(cloudId: string, state: AegisStoreState): Promise<void> {
    // Keep KVS document compact to protect Forge storage/read quotas
    const trimmed: AegisStoreState = {
      ...state,
      nodes: state.nodes.slice(0, 100),
      edges: state.edges.slice(0, 200),
      actionRequests: state.actionRequests.slice(0, 50),
      findings: state.findings.slice(0, 50),
      ledger: state.ledger.slice(-150),
    };
    await kvs.set(stateKey(cloudId), trimmed);
    warmStateCache.set(cloudId, { state: structuredClone(trimmed), expiresAt: Date.now() + CACHE_TTL_MS });
  }

  async acquireLease(key: string, ttlSeconds: number): Promise<boolean> {
    const fullKey = `lock:exec:${key}`;
    const existing = (await kvs.get(fullKey)) as { expiresAt: number } | undefined;
    const now = Date.now();
    if (existing && existing.expiresAt > now) return false;
    await kvs.set(fullKey, { expiresAt: now + ttlSeconds * 1000 });
    return true;
  }

  async releaseLease(key: string): Promise<void> {
    await kvs.delete(`lock:exec:${key}`);
  }

  async hasSeenEvent(eventId: string): Promise<boolean> {
    const seen = await kvs.get(`evt:seen:${eventId}`);
    return Boolean(seen);
  }

  async markEventSeen(eventId: string, ttlSeconds = 3600): Promise<void> {
    await kvs.set(`evt:seen:${eventId}`, { seenAt: Date.now(), ttlSeconds });
  }

  async checkIdempotency(key: string): Promise<string | null> {
    const val = (await kvs.get(`idem:act:${key}`)) as string | undefined;
    return val ?? null;
  }

  async saveIdempotency(key: string, resultJson: string): Promise<void> {
    await kvs.set(`idem:act:${key}`, resultJson);
  }

  async checkRateLimit(actorKey: string, limitPerMinute: number): Promise<boolean> {
    const fullKey = `rl:${actorKey}`;
    const now = Date.now();
    const bucket = (await kvs.get(fullKey)) as { count: number; resetAt: number } | undefined;
    if (!bucket || bucket.resetAt <= now) {
      await kvs.set(fullKey, { count: 1, resetAt: now + 60_000 });
      return true;
    }
    if (bucket.count >= limitPerMinute) return false;
    await kvs.set(fullKey, { count: bucket.count + 1, resetAt: bucket.resetAt });
    return true;
  }
}
