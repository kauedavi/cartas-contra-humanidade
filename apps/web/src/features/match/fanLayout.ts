/**
 * Geometria da mão em leque (modo 3D): cada carta gira em torno de um ponto bem abaixo da tela,
 * e o conjunto forma um arco, como cartas seguradas numa mão.
 */

/** Giro máximo entre duas cartas vizinhas, em graus (mãos pequenas ficam menos abertas). */
const MAX_STEP_DEG = 6;
/** Abertura máxima do leque, de uma ponta à outra, em graus. */
const MAX_SPREAD_DEG = 54;

/** Ângulo (em graus) de cada carta do leque, da esquerda para a direita, centrado em zero. */
export function fanAngles(count: number): readonly number[] {
  if (count <= 1) return count === 1 ? [0] : [];
  const step = Math.min(MAX_STEP_DEG, MAX_SPREAD_DEG / (count - 1));
  const middle = (count - 1) / 2;
  return Array.from({ length: count }, (_, index) => (index - middle) * step);
}
