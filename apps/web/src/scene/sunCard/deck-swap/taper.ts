import type { Point } from '../kit';

/**
 * Lados esquerdo e direito de uma faixa que segue `spine`, com a largura dada em cada ponto
 * (dedos das garras, que afinam até a unha, e setas do índice, que engrossam até a ponta).
 */
export function taperedSides(
  spine: readonly Point[],
  widths: readonly number[],
): readonly [Point[], Point[]] {
  const left: Point[] = [];
  const right: Point[] = [];
  spine.forEach(([x, y], index) => {
    const previous = spine[Math.max(0, index - 1)] ?? [x, y];
    const next = spine[Math.min(spine.length - 1, index + 1)] ?? [x, y];
    const length = Math.hypot(next[0] - previous[0], next[1] - previous[1]) || 1;
    const nx = -(next[1] - previous[1]) / length;
    const ny = (next[0] - previous[0]) / length;
    const half = (widths[index] ?? 0) / 2;
    left.push([x + nx * half, y + ny * half]);
    right.push([x - nx * half, y - ny * half]);
  });
  return [left, right];
}

/** Contorno fechado da faixa (lado esquerdo e, de volta, o direito). */
export function taperedOutline(spine: readonly Point[], widths: readonly number[]): Point[] {
  const [left, right] = taperedSides(spine, widths);
  return [...left, ...right.reverse()];
}
