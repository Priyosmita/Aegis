// In-memory repository implementation for unit & integration tests.
// Mirrors ForgeKvsRepository semantics 1-to-1 with zero @forge/* imports.

import type { AegisRepository, AegisStoreState } from '../../domain/ports';
import { buildMeridianPayState } from '../../shared/fixtures/meridianpay';

export class InMemoryAegisRepository implements AegisRepository {
  private states = new Map<string, AegisStoreState>();
  private leases = new Map<string, number>();
  private seenEvents = new Map<string, number>();
  private idem = new Map<string, string>();
  private rateBuckets = new Map<string, { count: number; resetAt: number }>();

  async loadState(cloudId: string): Promise<AegisStoreState> {
    let existing = this.states.get(cloudId);
    if (!existing) {
      existing = buildMeridianPayState(cloudId);
      this.states.set(cloudId, existing);
    }
    return structuredClone(existing);
  }

  async saveState(cloudId: string, state: AegisStoreState): Promise<void> {
    this.states.set(cloudId, structuredClone(state));
  }

  async acquireLease(key: string, ttlSeconds: number): Promise<boolean> {
    const now = Date.now();
    const expiresAt = this.leases.get(key) ?? 0;
    if (expiresAt > now) return false;
    this.leases.set(key, now + ttlSeconds * 1000);
    return true;
  }

  async releaseLease(key: string): Promise<void> {
    this.leases.delete(key);
  }

  async hasSeenEvent(eventId: string): Promise<boolean> {
    const expiresAt = this.seenEvents.get(eventId) ?? 0;
    return expiresAt > Date.now();
  }

  async markEventSeen(eventId: string, ttlSeconds = 3600): Promise<void> {
    this.seenEvents.set(eventId, Date.now() + ttlSeconds * 1000);
  }

  async checkIdempotency(key: string): Promise<string | null> {
    return this.idem.get(key) ?? null;
  }

  async saveIdempotency(key: string, resultJson: string): Promise<void> {
    this.idem.set(key, resultJson);
  }

  async checkRateLimit(actorKey: string, limitPerMinute: number): Promise<boolean> {
    const now = Date.now();
    const bucket = this.rateBuckets.get(actorKey);
    if (!bucket || bucket.resetAt <= now) {
      this.rateBuckets.set(actorKey, { count: 1, resetAt: now + 60_000 });
      return true;
    }
    if (bucket.count >= limitPerMinute) return false;
    bucket.count += 1;
    return true;
  }
}
