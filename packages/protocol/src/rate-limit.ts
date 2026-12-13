export interface RateLimit {
  /** Rajada máxima de mensagens seguidas. */
  readonly capacity: number;
  /** Mensagens liberadas por segundo depois da rajada. */
  readonly refillPerSecond: number;
}

/**
 * Limites do chat e dos emotes (RE-06). O anfitrião descarta o que passar disso; o jogador
 * aplica o mesmo limite antes de enviar, para avisar na hora ("calma!") em vez de sumir
 * com a mensagem.
 */
export const CHAT_RATE_LIMIT: RateLimit = { capacity: 4, refillPerSecond: 0.5 };
export const EMOTE_RATE_LIMIT: RateLimit = { capacity: 3, refillPerSecond: 0.4 };

/**
 * Limite de mensagens por remetente ("balde de fichas"): cada mensagem gasta uma ficha,
 * e as fichas voltam com o tempo. A chave identifica o remetente (conexão ou jogador).
 */
export function createRateLimiter(limit: RateLimit, now: () => number) {
  const buckets = new Map<string, { tokens: number; updatedAt: number }>();

  return {
    allow(key: string): boolean {
      const time = now();
      const bucket = buckets.get(key) ?? { tokens: limit.capacity, updatedAt: time };
      const refilled = ((time - bucket.updatedAt) / 1000) * limit.refillPerSecond;
      const tokens = Math.min(limit.capacity, bucket.tokens + refilled);
      const allowed = tokens >= 1;
      buckets.set(key, { tokens: allowed ? tokens - 1 : tokens, updatedAt: time });
      return allowed;
    },
    forget(key: string): void {
      buckets.delete(key);
    },
  };
}

export type RateLimiter = ReturnType<typeof createRateLimiter>;
