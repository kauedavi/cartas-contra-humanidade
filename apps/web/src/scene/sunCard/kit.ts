/**
 * Ferramentas de desenho das cartas do SUN (canvas 500 × 700, proporção 5:7).
 * Trazidas do rascunho aprovado na etapa U0 (`docs/rascunho-cartas.html`).
 */

/** Ponto 2D no canvas da carta. */
export type Point = readonly [number, number];

export const CARD_W = 500;
export const CARD_H = 700;
export const CENTER: Point = [CARD_W / 2, CARD_H / 2];
/** Tinta escura dos contornos. */
export const INK = '#120d2b';
export const CARD_FONT = '"Arial Black", "Arial Bold", Arial, sans-serif';

/** Números pseudoaleatórios com semente: a mesma carta sai sempre igual. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function hashOf(text: string): number {
  let hash = 2166136261;
  for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return hash >>> 0;
}

function rgbOf(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Cor #rrggbb com transparência. */
export function alpha(hex: string, amount: number): string {
  const [r, g, b] = rgbOf(hex);
  return `rgb(${r} ${g} ${b} / ${amount})`;
}

/** Mistura duas cores #rrggbb (t = 0 devolve a primeira). */
export function mix(hexA: string, hexB: string, t: number): string {
  const a = rgbOf(hexA);
  const b = rgbOf(hexB);
  const parts = a.map((value, index) =>
    Math.round(value + ((b[index] ?? 0) - value) * t)
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${parts.join('')}`;
}

export function glow(ctx: CanvasRenderingContext2D, color: string, blur: number): void {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

export function noGlow(ctx: CanvasRenderingContext2D): void {
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}

export function polyPath(points: readonly Point[], isClosed = true): Path2D {
  const path = new Path2D();
  points.forEach(([x, y], index) => (index === 0 ? path.moveTo(x, y) : path.lineTo(x, y)));
  if (isClosed) path.closePath();
  return path;
}

/** Polígono regular centrado em (0, 0). */
export function regular(count: number, radius: number, rotation = 0): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = rotation + (index / count) * Math.PI * 2;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
}

/** Degradê vertical (em unidades da forma: de y0 a y1). */
export function verticalGradient(
  ctx: CanvasRenderingContext2D,
  stops: readonly (readonly [number, string])[],
  y0 = -0.5,
  y1 = 0.5,
): CanvasGradient {
  const gradient = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  return gradient;
}

function cubicAt(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [
    a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],
    a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1],
  ];
}

export function sampleCubic(curve: readonly [Point, Point, Point, Point], steps: number): Point[] {
  return Array.from({ length: steps + 1 }, (_, index) => cubicAt(...curve, index / steps));
}

/** Normal da reta a→d, virada para o lado de `towards`. */
function normalTowards(a: Point, direction: Point, towards: Point): Point {
  const normal: Point = [-direction[1], direction[0]];
  const side = (towards[0] - a[0]) * normal[0] + (towards[1] - a[1]) * normal[1];
  return side < 0 ? [-normal[0], -normal[1]] : normal;
}

/** Troca um trecho da linha (pontos `from` a `to`) por um zigue-zague de raio, virado para `towards`. */
export function withKink(
  points: readonly Point[],
  from: number,
  to: number,
  amplitude: number,
  towards: Point,
): Point[] {
  const a = points[from];
  const d = points[to];
  if (!a || !d) return [...points];
  const length = Math.hypot(d[0] - a[0], d[1] - a[1]);
  const direction: Point = [(d[0] - a[0]) / length, (d[1] - a[1]) / length];
  const normal = normalTowards(a, direction, towards);
  const at = (along: number, side: number): Point => [
    a[0] + direction[0] * length * along + normal[0] * amplitude * side,
    a[1] + direction[1] * length * along + normal[1] * amplitude * side,
  ];
  return [...points.slice(0, from + 1), at(0.62, 1), at(0.38, -0.45), ...points.slice(to)];
}

/** Linha paralela, deslocada `distance` na direção de `towards`. */
export function offsetLine(points: readonly Point[], distance: number, towards: Point): Point[] {
  return points.map((point, index): Point => {
    const previous = points[Math.max(0, index - 1)] ?? point;
    const next = points[Math.min(points.length - 1, index + 1)] ?? point;
    const length = Math.hypot(next[0] - previous[0], next[1] - previous[1]) || 1;
    const direction: Point = [(next[0] - previous[0]) / length, (next[1] - previous[1]) / length];
    const normal = normalTowards(point, direction, towards);
    return [point[0] + normal[0] * distance, point[1] + normal[1] * distance];
  });
}

/** Desenha o canto de cima e repete girado 180° no canto de baixo. */
export function corners(ctx: CanvasRenderingContext2D, drawCorner: () => void): void {
  drawCorner();
  ctx.save();
  ctx.translate(CARD_W, CARD_H);
  ctx.rotate(Math.PI);
  drawCorner();
  ctx.restore();
}
