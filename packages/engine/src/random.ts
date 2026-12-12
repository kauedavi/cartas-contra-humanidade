/** Função que devolve um número em [0, 1), como `Math.random`. */
export type RandomSource = () => number;

/**
 * Gerador pseudoaleatório determinístico (mulberry32).
 * Com a mesma semente, gera sempre a mesma sequência: útil para testes
 * e para reproduzir partidas ao investigar bugs.
 */
export function createSeededRandom(seed: number): RandomSource {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Embaralha (Fisher–Yates) sem alterar o array original.
 * A aleatoriedade é recebida por parâmetro para o motor continuar puro e testável.
 */
export function shuffle<T>(items: readonly T[], random: RandomSource): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j] as T, result[i] as T];
  }
  return result;
}
