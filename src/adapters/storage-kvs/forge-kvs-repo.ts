// Forge KVS Repository Adapter (uses @forge/kvs).
// Implements AegisRepository behind clean port interfaces so Forge SQL can be dropped in
// without changing any domain or application service code.

import { kvs } from '@forge/kvs';
import type { AegisRepository, AegisStoreState } from '../../domain/ports';
import { buildMeridianPayState } from '../../shared/fixtures/meridianpay';

const stateKey = (cloudId: string) => `aegis:state:${cloudId}`;

export class ForgeKvsRepository implements AegisRepository {
  async loadState(cloudId: string): Promise<AegisStoreState> {
    const saved = (await kvs.get(stateKey(cloudId))) as AegisStoreState | undefined;
    if (saved) return saved;
    const seeded = buildMeridianPayState(cloudId);
    await kvs.set(stateKey(cloudId), seeded);
    return seeded;
  }

  async saveState(cloudId: string, state: AegisStoreState): Promise<void> {
    await kvs.set(stateKey(cloudId), state);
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
