import type { PeerId } from '@cah/net';

export interface RateLimit {
  /** Rajada máxima de mensagens seguidas. */
  readonly capacity: number;
  /** Mensagens liberadas por segundo depois da rajada. */
  readonly refillPerSecond: number;
}

/**
 * Limite de mensagens por conexão ("balde de fichas"): cada mensagem gasta uma
 * ficha, e as fichas voltam com o tempo. Protege o anfitrião contra spam.
 */
export function createRateLimiter(limit: RateLimit, now: () => number) {
  const buckets = new Map<PeerId, { tokens: number; updatedAt: number }>();

  return {
    allow(peer: PeerId): boolean {
      const time = now();
      const bucket = buckets.get(peer) ?? { tokens: limit.capacity, updatedAt: time };
      const refilled = ((time - bucket.updatedAt) / 1000) * limit.refillPerSecond;
      const tokens = Math.min(limit.capacity, bucket.tokens + refilled);
      const allowed = tokens >= 1;
      buckets.set(peer, { tokens: allowed ? tokens - 1 : tokens, updatedAt: time });
      return allowed;
    },
    forget(peer: PeerId): void {
      buckets.delete(peer);
    },
  };
}
