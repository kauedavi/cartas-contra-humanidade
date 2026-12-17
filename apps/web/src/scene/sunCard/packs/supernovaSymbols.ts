import type { Point } from '../kit';
import type { Shape, Stroke } from '../shapes';
import {
  TAU,
  arc,
  box,
  chamfered,
  circle,
  ellipseArc,
  filled,
  lined,
  placed,
  polar,
  ring,
  star,
} from './geometry';
import { part, type PackSymbol } from './symbol';

/** Símbolos das cartas do Supernova: exagero, compras enormes e efeitos em todos. */

/* ---------- Congelar: floco de neve ---------- */

const ARMS = 6;
const BRANCHES = [
  [0.2, 0.13],
  [0.33, 0.1],
] as const;

function snowflake(): Shape {
  const strokes: Stroke[] = [];
  for (let i = 0; i < ARMS; i += 1) {
    const angle = (i * TAU) / ARMS - Math.PI / 2;
    strokes.push({ points: [[0, 0], polar([0, 0], 0.48, angle)], width: 0.075, cap: 'butt' });
    for (const [along, length] of BRANCHES) {
      const base = polar([0, 0], along, angle);
      for (const side of [-1, 1]) {
        strokes.push({
          points: [base, polar(base, length, angle + side * 0.75)],
          width: 0.055,
          cap: 'butt',
        });
      }
    }
  }
  return { strokes, fills: [] };
}

export const SNOWFLAKE: PackSymbol = [
  part(snowflake(), 'main'),
  part(filled(circle(0.1, [0, 0], 6)), 'light'),
];

/* ---------- Duelo: duas espadas cruzadas ---------- */

const BLADE: Point[] = [
  [0, -0.56],
  [0.045, -0.48],
  [0.045, 0.16],
  [-0.045, 0.16],
  [-0.045, -0.48],
];
const HILT = filled(
  chamfered(-0.17, 0.16, 0.17, 0.23, 0.03),
  box(-0.03, 0.23, 0.03, 0.38),
  circle(0.055, [0, 0.43], 18),
);
const SWORD_TILT = 0.72;

export const DUEL: PackSymbol = [-SWORD_TILT, SWORD_TILT].flatMap((rotation) => [
  part(placed(filled(BLADE), { rotation }), 'light'),
  part(placed(HILT, { rotation }), 'accent'),
]);

/* ---------- Mão Aberta: o olho que vê a mão de todo mundo ---------- */

const LID_STEPS = 16;
const lid = (height: number) =>
  Array.from({ length: LID_STEPS + 1 }, (_, i): Point => {
    const t = (i / LID_STEPS) * 2 - 1;
    return [0.46 * t, height * (1 - t * t)];
  });
const EYE_OUTLINE: Point[] = [...lid(-0.24), ...lid(0.2).reverse().slice(1, -1)];
const LASHES: Point[][] = [-0.6, -0.3, 0, 0.3, 0.6].map((t) => {
  const base: Point = [0.46 * t, -0.24 * (1 - t * t) - 0.03];
  const angle = -Math.PI / 2 + t * 0.7;
  return [base, polar(base, 0.11, angle)];
});

export const EYE: PackSymbol = [
  part(lined(0.045, LASHES, { cap: 'butt' }), 'light'),
  part(filled(EYE_OUTLINE), 'light'),
  part(filled(circle(0.15, [0, -0.01])), 'main'),
  part(filled(circle(0.065, [0, -0.01], 20)), 'shade'),
  part(filled(circle(0.03, [-0.05, -0.06], 12)), 'light'),
];

/* ---------- Imposto Solar: moeda com o sol cunhado ---------- */

export const COIN: PackSymbol = [
  part(filled(circle(0.36)), 'accent'),
  part(ring(0.28, 0.03), 'light'),
  part(filled(star(8, 0.21, 0.11)), 'main'),
  part(filled(circle(0.09, [0, 0], 20)), 'light'),
];

/* ---------- Ícones dos cantos das cartas com arte própria ---------- */

const FALL_HEAD: Point = [-0.18, 0.18];
const TAIL_ANGLE = -Math.PI / 4;
const meteorTail = (offset: number, length: number): Point[] => {
  const start = polar(FALL_HEAD, offset, TAIL_ANGLE + Math.PI / 2);
  return [start, polar(start, length, TAIL_ANGLE)];
};

/** Chuva de Meteoros: pedra com o rastro de fogo. */
export const METEOR_ICON: PackSymbol = [
  part(
    lined(0.065, [meteorTail(0.1, 0.48), meteorTail(0, 0.62), meteorTail(-0.1, 0.46)], {
      cap: 'round',
    }),
    'light',
  ),
  part(filled(circle(0.17, FALL_HEAD, 24)), 'main'),
];

const DISK_TILT = -0.3;

/** Buraco Negro: disco escuro com o anel de matéria passando por trás e pela frente. */
export const BLACK_HOLE_ICON: PackSymbol = [
  part(lined(0.06, [ellipseArc(0.46, 0.13, Math.PI, TAU, DISK_TILT)]), 'main'),
  part(filled(circle(0.2)), 'shade'),
  part(lined(0.06, [ellipseArc(0.46, 0.13, 0, Math.PI, DISK_TILT)]), 'main'),
];

/** Erupção Solar: o sol com um arco de fogo saltando dele. */
export const SOLAR_FLARE_ICON: PackSymbol = [
  part(lined(0.07, [arc(0.17, Math.PI, TAU, [0.05, -0.17], 16)]), 'light'),
  part(filled(circle(0.27, [0, 0.08])), 'main'),
];
