import type { Point } from '../kit';
import { STROKE_WIDTH, mergeShapes, type Shape, type Stroke } from '../shapes';

/**
 * Geometria dos símbolos dos pacotes, em "em" (1 em = tamanho do símbolo, centrado em 0, 0),
 * no mesmo formato de esqueleto das outras cartas (`Shape`: traços e preenchimentos).
 */

export const TAU = Math.PI * 2;

/** Ponto a `radius` de `center`, no ângulo `angle`. */
export function polar([cx, cy]: Point, radius: number, angle: number): Point {
  return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
}

/** Pontos de um arco aberto, de `start` a `end`. */
export function arc(
  radius: number,
  start: number,
  end: number,
  center: Point = [0, 0],
  steps = 24,
): Point[] {
  return Array.from({ length: steps + 1 }, (_, i) =>
    polar(center, radius, start + ((end - start) * i) / steps),
  );
}

/** Pontos de um arco de elipse (girada de `tilt`). */
export function ellipseArc(
  rx: number,
  ry: number,
  start: number,
  end: number,
  tilt = 0,
  steps = 24,
): Point[] {
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  return arc(1, start, end, [0, 0], steps).map(([x, y]): Point => {
    const [ex, ey] = [x * rx, y * ry];
    return [ex * cos - ey * sin, ex * sin + ey * cos];
  });
}

/** Círculo como polígono. */
export function circle(radius: number, center: Point = [0, 0], steps = 40): Point[] {
  return arc(radius, 0, TAU, center, steps).slice(0, -1);
}

export function box(x0: number, y0: number, x1: number, y1: number): Point[] {
  return [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
}

/** Retângulo com os cantos chanfrados (o mesmo jeito angular da fonte do SUN). */
export function chamfered(x0: number, y0: number, x1: number, y1: number, cut: number): Point[] {
  return [
    [x0 + cut, y0],
    [x1 - cut, y0],
    [x1, y0 + cut],
    [x1, y1 - cut],
    [x1 - cut, y1],
    [x0 + cut, y1],
    [x0, y1 - cut],
    [x0, y0 + cut],
  ];
}

/** Barra reta centrada em `center`, deitada no ângulo `angle`. */
export function bar(center: Point, angle: number, halfLength: number, halfWidth: number): Point[] {
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
  const [nx, ny] = [-uy, ux];
  const corner = (along: number, side: number): Point => [
    center[0] + ux * along * halfLength + nx * side * halfWidth,
    center[1] + uy * along * halfLength + ny * side * halfWidth,
  ];
  return [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
}

/** Estrela de `tips` pontas. */
export function star(
  tips: number,
  outer: number,
  inner: number,
  center: Point = [0, 0],
  rotation = -Math.PI / 2,
): Point[] {
  return Array.from({ length: tips * 2 }, (_, i) =>
    polar(center, i % 2 === 0 ? outer : inner, rotation + (i * Math.PI) / tips),
  );
}

/** Ponto entre `a` e `b` (t = 0 devolve `a`). */
export function lerp(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

/** Seta reta de `from` até `tip`: haste e ponta triangular. */
export function arrow(from: Point, tip: Point, width: number, head: number): Shape {
  const length = Math.hypot(tip[0] - from[0], tip[1] - from[1]) || 1;
  const [ux, uy] = [(tip[0] - from[0]) / length, (tip[1] - from[1]) / length];
  const base: Point = [tip[0] - ux * head, tip[1] - uy * head];
  const half = head * 0.72;
  return {
    strokes: [{ points: [from, lerp(from, tip, 1 - (head * 0.8) / length)], width, cap: 'butt' }],
    fills: [
      [tip, [base[0] - uy * half, base[1] + ux * half], [base[0] + uy * half, base[1] - ux * half]],
    ],
  };
}

/** Forma só com preenchimentos. */
export function filled(...polygons: (readonly Point[])[]): Shape {
  return { strokes: [], fills: polygons };
}

/** Forma só com traços da mesma espessura. */
export function lined(
  width: number,
  lines: readonly (readonly Point[])[],
  options: Pick<Stroke, 'cap' | 'isClosed'> = {},
): Shape {
  return { strokes: lines.map((points) => ({ points, width, ...options })), fills: [] };
}

/** Junta formas numa só (pintadas juntas, com as mesmas camadas). */
export function joined(...shapes: Shape[]): Shape {
  return mergeShapes(...shapes);
}

/** Contorno fechado de um círculo (anel). */
export function ring(radius: number, width: number, center: Point = [0, 0]): Shape {
  return lined(width, [circle(radius, center)], { isClosed: true });
}

interface Placement {
  readonly dx?: number;
  readonly dy?: number;
  readonly rotation?: number;
  readonly scale?: number;
}

/** Gira, muda o tamanho e move uma forma (as espessuras acompanham o tamanho). */
export function placed(
  shape: Shape,
  { dx = 0, dy = 0, rotation = 0, scale = 1 }: Placement,
): Shape {
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  const move = ([x, y]: Point): Point => [
    (x * cos - y * sin) * scale + dx,
    (x * sin + y * cos) * scale + dy,
  ];
  return {
    strokes: shape.strokes.map((stroke) => ({
      ...stroke,
      points: stroke.points.map(move),
      width: (stroke.width ?? STROKE_WIDTH) * scale,
    })),
    fills: shape.fills.map((fill) => fill.map(move)),
  };
}

/** Espelha os pontos na horizontal (lado esquerdo ↔ direito). */
export function mirrored(points: readonly Point[]): Point[] {
  return points.map(([x, y]): Point => [-x, y]);
}
