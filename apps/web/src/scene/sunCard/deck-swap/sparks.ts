import { glow, noGlow, polyPath, seeded, type Point } from '../kit';

/** Faíscas elétricas: linhas em zigue-zague com brilho colorido e miolo branco. */

export interface SparkStyle {
  readonly color: string;
  readonly width: number;
  /** Quanto a linha treme, em proporção do comprimento de cada trecho. */
  readonly roughness?: number;
  /** Quantos galhos finos saem da linha principal. */
  readonly branches?: number;
}

/** Trecho mais curto que ainda ganha um zigue-zague (em pixels). */
const MIN_SEGMENT = 5;
const MAX_DEPTH = 4;
const BRANCH_REACH = { min: 6, extra: 14 } as const;
const BRANCH_SPREAD = 1.1;

/** Pontos de a até b (sem o b), entortando o meio para um lado aleatório a cada divisão. */
function displaced(
  a: Point,
  b: Point,
  random: () => number,
  roughness: number,
  depth: number,
): Point[] {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (depth === 0 || length < MIN_SEGMENT) return [a];
  const offset = (random() - 0.5) * length * roughness;
  const middle: Point = [
    (a[0] + b[0]) / 2 - ((b[1] - a[1]) / length) * offset,
    (a[1] + b[1]) / 2 + ((b[0] - a[0]) / length) * offset,
  ];
  return [
    ...displaced(a, middle, random, roughness, depth - 1),
    ...displaced(middle, b, random, roughness, depth - 1),
  ];
}

/** Linha de raio passando pelos pontos de apoio, tremendo entre eles. */
function jagged(waypoints: readonly Point[], random: () => number, roughness: number): Point[] {
  const points: Point[] = [];
  waypoints.forEach((point, index) => {
    const next = waypoints[index + 1];
    if (next) points.push(...displaced(point, next, random, roughness, MAX_DEPTH));
    else points.push(point);
  });
  return points;
}

function strokeSpark(
  ctx: CanvasRenderingContext2D,
  points: readonly Point[],
  color: string,
  width: number,
) {
  const path = polyPath(points, false);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  glow(ctx, color, width * 5);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(path);
  noGlow(ctx);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = width * 0.38;
  ctx.stroke(path);
  ctx.restore();
}

/** Faísca passando por `waypoints`, com galhos mais finos (sempre igual para a mesma semente). */
export function paintSpark(
  ctx: CanvasRenderingContext2D,
  waypoints: readonly Point[],
  seed: number,
  style: SparkStyle,
): void {
  const random = seeded(seed);
  const roughness = style.roughness ?? 0.35;
  const main = jagged(waypoints, random, roughness);
  strokeSpark(ctx, main, style.color, style.width);
  const first = waypoints[0];
  const last = waypoints[waypoints.length - 1];
  if (!first || !last) return;
  const heading = Math.atan2(last[1] - first[1], last[0] - first[0]);
  for (let index = 0; index < (style.branches ?? 0); index += 1) {
    const start = main[1 + Math.floor(random() * (main.length - 2))] ?? first;
    const angle = heading + (random() - 0.5) * 2 * BRANCH_SPREAD;
    const reach = BRANCH_REACH.min + random() * BRANCH_REACH.extra;
    const end: Point = [start[0] + Math.cos(angle) * reach, start[1] + Math.sin(angle) * reach];
    strokeSpark(ctx, jagged([start, end], random, roughness), style.color, style.width * 0.55);
  }
}
