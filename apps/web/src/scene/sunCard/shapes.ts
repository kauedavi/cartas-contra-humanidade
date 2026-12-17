import { regular, withKink, type Point } from './kit';

/**
 * Formas desenhadas por "esqueleto": traços (linhas) e preenchimentos, em unidades de "em"
 * (1 em = altura do número). `paintShape` pinta o esqueleto em camadas.
 */

export interface Stroke {
  readonly points: readonly Point[];
  readonly isClosed?: boolean;
  /** Espessura própria (o padrão é `STROKE_WIDTH`). */
  readonly width?: number;
  readonly cap?: CanvasLineCap;
}

export interface Shape {
  readonly strokes: readonly Stroke[];
  readonly fills: readonly (readonly Point[])[];
}

/** Espessura do traço dos números e letras, em "em". */
export const STROKE_WIDTH = 0.17;

/* ---------- Fonte angular própria ---------- */

const GL = -0.235;
const GR = 0.235;
const GT = -0.415;
const GB = 0.415;
/** Tamanho do chanfro dos cantos. */
const GC = 0.13;

const open = (...points: Point[]): Stroke => ({ points });
const loop = (...points: Point[]): Stroke => ({ points, isClosed: true });

const GLYPHS: Readonly<Record<string, readonly Stroke[]>> = {
  0: [loop([GL, GT + GC], [GL + GC, GT], [GR, GT], [GR, GB - GC], [GR - GC, GB], [GL, GB])],
  1: [open([-0.15, GT + 0.13], [0.04, GT], [0.04, GB])],
  2: [open([GL, GT + 0.13], [GL + GC, GT], [GR, GT], [GR, -0.06], [GL, GB], [GR, GB])],
  3: [open([GL, GT], [GR, GT], [GR, GB - GC], [GR - GC, GB], [GL, GB]), open([-0.07, 0], [GR, 0])],
  4: [open([0.06, GT], [GL, 0.12], [GR, 0.12]), open([0.1, -0.12], [0.1, GB])],
  5: [
    open(
      [GR, GT],
      [GL, GT],
      [GL, -0.03],
      [GR - GC, -0.03],
      [GR, -0.03 + GC],
      [GR, GB - GC],
      [GR - GC, GB],
      [GL, GB],
    ),
  ],
  6: [
    open(
      [GR, GT],
      [GL + GC, GT],
      [GL, GT + GC],
      [GL, GB],
      [GR - GC, GB],
      [GR, GB - GC],
      [GR, 0],
      [GL, 0],
    ),
  ],
  7: [open([GL, GT], [GR, GT], [GR, -0.1], [-0.06, GB])],
  8: [
    loop(
      [GL + 0.02, GT + 0.1],
      [GL + 0.12, GT],
      [GR - 0.02, GT],
      [GR - 0.02, -0.02],
      [GL + 0.02, -0.02],
    ),
    loop([GL, -0.02], [GR, -0.02], [GR, GB - GC], [GR - GC, GB], [GL, GB]),
  ],
  9: [
    open(
      [GL, GB],
      [GR - GC, GB],
      [GR, GB - GC],
      [GR, GT],
      [GL + GC, GT],
      [GL, GT + GC],
      [GL, 0],
      [GR, 0],
    ),
  ],
  '+': [open([-0.17, 0], [0.17, 0]), open([0, -0.17], [0, 0.17])],
  '×': [open([-0.15, -0.15], [0.15, 0.15]), open([-0.15, 0.15], [0.15, -0.15])],
  '?': [
    open(
      [GL, GT + 0.12],
      [GL + GC, GT],
      [GR - GC, GT],
      [GR, GT + GC],
      [GR, -0.1],
      [0.02, 0],
      [0.02, 0.08],
    ),
    open([0.02, GB - 0.055], [0.02, GB]),
  ],
  S: [
    open(
      [GR, GT + 0.12],
      [GR - 0.12, GT],
      [GL + GC, GT],
      [GL, GT + GC],
      [GL, -0.03],
      [GR - GC, -0.03],
      [GR, -0.03 + GC],
      [GR, GB - GC],
      [GR - GC, GB],
      [GL + 0.12, GB],
      [GL, GB - 0.12],
    ),
  ],
  U: [open([GL, GT], [GL, GB - GC], [GL + GC, GB], [GR - GC, GB], [GR, GB - GC], [GR, GT])],
  N: [open([GL, GB], [GL, GT], [GR, GB], [GR, GT])],
};

function shift(stroke: Stroke, dx: number): Stroke {
  return { ...stroke, points: stroke.points.map(([x, y]): Point => [x + dx, y]) };
}

/** Junta os caracteres lado a lado, centralizados em (0, 0). */
export function textShape(text: string, tracking = 0.07): Shape {
  const strokes: Stroke[] = [];
  let cursor = 0;
  for (const char of text) {
    const glyph = GLYPHS[char];
    if (!glyph) throw new Error(`A fonte do SUN não tem o caractere "${char}".`);
    const xs = glyph.flatMap((stroke) => stroke.points.map(([x]) => x));
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    strokes.push(...glyph.map((stroke) => shift(stroke, cursor - minX + STROKE_WIDTH / 2)));
    cursor += maxX - minX + STROKE_WIDTH + tracking;
  }
  const half = (cursor - tracking) / 2;
  return { strokes: strokes.map((stroke) => shift(stroke, -half)), fills: [] };
}

/** 6 e 9 ganham um traço embaixo, para não confundir quando a carta está de ponta-cabeça. */
export function numberShape(value: number): Shape {
  const shape = textShape(String(value));
  if (value !== 6 && value !== 9) return shape;
  const underline: Stroke = {
    points: [
      [-0.16, 0.62],
      [0.16, 0.62],
    ],
    width: 0.07,
  };
  return { ...shape, strokes: [...shape.strokes, underline] };
}

export function mergeShapes(...shapes: Shape[]): Shape {
  return {
    strokes: shapes.flatMap((shape) => shape.strokes),
    fills: shapes.flatMap((shape) => shape.fills),
  };
}

function rotateShape(shape: Shape, angle: number): Shape {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const turn = ([x, y]: Point): Point => [x * cos - y * sin, x * sin + y * cos];
  return {
    strokes: shape.strokes.map((stroke) => ({ ...stroke, points: stroke.points.map(turn) })),
    fills: shape.fills.map((fill) => fill.map(turn)),
  };
}

/* ---------- Símbolos ---------- */

const BOLT: readonly Point[] = [
  [0.1, -0.5],
  [-0.3, 0.08],
  [-0.03, 0.08],
  [-0.15, 0.5],
  [0.3, -0.12],
  [0.03, -0.12],
  [0.18, -0.5],
];
export const BOLT_SHAPE: Shape = { strokes: [], fills: [BOLT] };

/** Sinal de "proibido" (círculo cortado) do Pular. */
export function ringSlashShape(): Shape {
  const d = 0.3 * Math.SQRT1_2;
  return {
    strokes: [
      { points: regular(28, 0.3), isClosed: true, width: 0.1 },
      {
        points: [
          [-d, d],
          [d, -d],
        ],
        width: 0.1,
        cap: 'butt',
      },
    ],
    fills: [],
  };
}

function arcPoints(radius: number, start: number, end: number, steps: number): Point[] {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const angle = start + ((end - start) * index) / steps;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
}

/** Seta curva com um zigue-zague de raio no meio da haste. */
function arrowShape(start: number, end: number, radius: number, width: number): Shape {
  const shaft = withKink(arcPoints(radius, start, end, 28), 12, 17, 0.075, [0, 0]);
  const tip: Point = [Math.cos(end) * radius, Math.sin(end) * radius];
  const along: Point = [-Math.sin(end), Math.cos(end)];
  const out: Point = [Math.cos(end), Math.sin(end)];
  const point = (s: number, o: number): Point => [
    tip[0] + along[0] * s + out[0] * o,
    tip[1] + along[1] * s + out[1] * o,
  ];
  return {
    strokes: [{ points: shaft, width }],
    fills: [[point(0.2, 0), point(-0.03, 0.17), point(-0.03, -0.17)]],
  };
}

/** Inverter: duas setas em círculo, uma em cada metade. */
export function reverseShape(): Shape {
  const arrow = arrowShape(Math.PI, Math.PI * 1.62, 0.3, 0.12);
  return mergeShapes(arrow, rotateShape(arrow, Math.PI));
}

/** Escudo com topo em ponta suave e base pontuda (centro em 0, 0; altura 1). */
function shieldPoints(): Point[] {
  const top: Point[] = [
    [-0.4, -0.37],
    [-0.13, -0.42],
    [0, -0.5],
    [0.13, -0.42],
    [0.4, -0.37],
  ];
  const side = Array.from({ length: 14 }, (_, index): Point => {
    const t = (index + 1) / 14;
    const u = 1 - t;
    return [u * u * 0.4 + 2 * u * t * 0.42, u * u * -0.37 + 2 * u * t * 0.22 + t * t * 0.5];
  });
  const left = side
    .slice(0, -1)
    .reverse()
    .map(([x, y]): Point => [-x, y]);
  return [...top, ...side, ...left];
}
export const SHIELD: readonly Point[] = shieldPoints();
