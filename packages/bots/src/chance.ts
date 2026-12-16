import type { RandomSource } from '@cah/game-kit';

/** Sorteia com probabilidade `probability` (de 0 a 1). */
export function chance(random: RandomSource, probability: number): boolean {
  return random() < probability;
}

/** Um item qualquer da lista (`undefined` se ela estiver vazia). */
export function pickOne<T>(items: readonly T[], random: RandomSource): T | undefined {
  return items[Math.floor(random() * items.length)];
}
