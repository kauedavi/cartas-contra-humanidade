import type { Point } from '../kit';
import { BOLT_SHAPE, ringSlashShape, textShape } from '../shapes';
import {
  TAU,
  arc,
  arrow,
  bar,
  box,
  chamfered,
  circle,
  filled,
  lerp,
  lined,
  mirrored,
  placed,
  ring,
  star,
} from './geometry';
import { part, type PackSymbol } from './symbol';

/** Símbolos das cartas do Eclipse: defesa, roubo e ataque com alvo. */

/* ---------- Refletor: o raio bate no espelho e volta para quem jogou ---------- */

const HIT: Point = [0.2, 0];
const INCOMING: Point = [-0.44, -0.36];
const RETURNING: Point = [-0.44, 0.36];
const DASHES = 4;

function dashes(from: Point, to: Point, count: number): Point[][] {
  return Array.from({ length: count }, (_, i) => [
    lerp(from, to, i / count),
    lerp(from, to, (i + 0.6) / count),
  ]);
}

export const REFLECT: PackSymbol = [
  part(lined(0.06, dashes(INCOMING, HIT, DASHES), { cap: 'butt' }), 'light'),
  part(filled(chamfered(0.25, -0.46, 0.37, 0.46, 0.05)), 'light'),
  part(arrow(HIT, RETURNING, 0.11, 0.22), 'main'),
  part(filled(star(4, 0.11, 0.03, HIT)), 'accent'),
];

/* ---------- Desvio: o acúmulo bate na placa e segue de lado ---------- */

const TURN_CENTER: Point = [-0.1, -0.02];
const TURN_RADIUS = 0.2;
const DEFLECT_PATH: Point[] = [
  [-0.3, -0.44],
  ...arc(TURN_RADIUS, Math.PI, Math.PI / 2, TURN_CENTER, 12),
  [0.26, 0.18],
];
const PLATE_CENTER: Point = [-0.34, 0.22];

export const DEFLECT: PackSymbol = [
  part(filled(bar(PLATE_CENTER, Math.PI / 4, 0.17, 0.045)), 'accent'),
  part(lined(0.11, [DEFLECT_PATH], { cap: 'butt' }), 'main'),
  part(arrow([0.18, 0.18], [0.46, 0.18], 0.11, 0.24), 'main'),
];

/* ---------- Anular: o "+" proibido ---------- */

export const NULLIFY: PackSymbol = [
  part(placed(textShape('+'), { scale: 1.5 }), 'light'),
  part(placed(ringSlashShape(), { scale: 1.45 }), 'main'),
];

/* ---------- Assalto: máscara de ladrão com os olhos acesos ---------- */

const MASK: Point[] = [
  [-0.5, -0.04],
  [-0.4, -0.15],
  [-0.2, -0.18],
  [-0.06, -0.13],
  [0, -0.09],
  [0.06, -0.13],
  [0.2, -0.18],
  [0.4, -0.15],
  [0.5, -0.04],
  [0.42, 0.1],
  [0.24, 0.15],
  [0.08, 0.12],
  [0, 0.06],
  [-0.08, 0.12],
  [-0.24, 0.15],
  [-0.42, 0.1],
];
const LEFT_EYE: Point[] = [
  [-0.31, 0],
  [-0.23, -0.06],
  [-0.12, -0.055],
  [-0.06, 0],
  [-0.13, 0.045],
  [-0.24, 0.045],
];
const MASK_TIES: Point[][] = [
  [
    [0.44, -0.02],
    [0.58, 0.16],
    [0.51, 0.22],
    [0.4, 0.07],
  ],
  [
    [0.41, 0.04],
    [0.47, 0.3],
    [0.39, 0.32],
    [0.36, 0.09],
  ],
];

export const MASK_SYMBOL: PackSymbol = [
  part(filled(...MASK_TIES), 'shade'),
  part(filled(MASK), 'shade'),
  part(filled(LEFT_EYE, mirrored(LEFT_EYE)), 'main'),
];

/* ---------- Presente de Grego: caixa de presente soltando faíscas ---------- */

const BOW_LEFT: Point[] = [
  [-0.02, -0.19],
  [-0.14, -0.34],
  [-0.3, -0.4],
  [-0.34, -0.3],
  [-0.26, -0.21],
  [-0.1, -0.18],
];
const GIFT_BOX: PackSymbol = [
  part(filled(box(-0.34, -0.02, 0.34, 0.42)), 'main'),
  part(filled(box(-0.4, -0.18, 0.4, -0.02)), 'main'),
  part(filled(box(-0.065, -0.18, 0.065, 0.42)), 'accent'),
  part(filled(BOW_LEFT, mirrored(BOW_LEFT)), 'accent'),
  part(filled(circle(0.07, [0, -0.2], 20)), 'accent'),
];
const SPARKS = [
  placed(BOLT_SHAPE, { dx: -0.48, dy: -0.36, scale: 0.26, rotation: -0.5 }),
  placed(BOLT_SHAPE, { dx: 0.48, dy: -0.36, scale: 0.26, rotation: 0.5 }),
];

export const GIFT: PackSymbol = [...GIFT_BOX, ...SPARKS.map((spark) => part(spark, 'light'))];
export const GIFT_ICON: PackSymbol = GIFT_BOX;

/* ---------- Telescópio: luneta no tripé, mirando uma estrela ---------- */

const TELESCOPE_TILT = -0.5;
const TUBE_LIFT = -0.1;
const tube = (polygon: Point[]) =>
  placed(filled(polygon), { rotation: TELESCOPE_TILT, dy: TUBE_LIFT });
const TRIPOD: Point[][] = [
  [
    [0, -0.05],
    [-0.24, 0.46],
  ],
  [
    [0, -0.05],
    [0, 0.48],
  ],
  [
    [0, -0.05],
    [0.24, 0.46],
  ],
];

export const TELESCOPE: PackSymbol = [
  part(lined(0.05, TRIPOD, { cap: 'butt' }), 'light'),
  part(tube(box(-0.46, -0.045, -0.34, 0.045)), 'main'),
  part(
    tube([
      [-0.34, -0.07],
      [0.16, -0.1],
      [0.16, 0.1],
      [-0.34, 0.07],
    ]),
    'main',
  ),
  part(
    tube([
      [0.16, -0.13],
      [0.34, -0.145],
      [0.34, 0.145],
      [0.16, 0.13],
    ]),
    'main',
  ),
  part(tube(box(-0.06, -0.1, 0.01, 0.1)), 'accent'),
  part(filled(star(4, 0.1, 0.028, [0.38, -0.42])), 'accent'),
];

/* ---------- Mira: retícula com o ponto no meio ---------- */

const TICKS: Point[][] = [0, 1, 2, 3].map((i) => {
  const angle = (i * Math.PI) / 2;
  return [
    [Math.cos(angle) * 0.2, Math.sin(angle) * 0.2],
    [Math.cos(angle) * 0.48, Math.sin(angle) * 0.48],
  ];
});

export const CROSSHAIR: PackSymbol = [
  part(ring(0.32, 0.07), 'main'),
  part(lined(0.07, TICKS, { cap: 'butt' }), 'main'),
  part(ring(0.14, 0.035), 'light'),
  part(filled(circle(0.045, [0, 0], 16)), 'accent'),
];

/* ---------- Eco: ondas saindo para os dois lados ---------- */

const WAVE_RADII = [0.2, 0.31, 0.42] as const;
const WAVE_SPAN = 0.6;

export const ECHO: PackSymbol = [
  part(
    lined(
      0.065,
      WAVE_RADII.flatMap((radius) => [
        arc(radius, -WAVE_SPAN, WAVE_SPAN, [0, 0], 12),
        arc(radius, Math.PI - WAVE_SPAN, Math.PI + WAVE_SPAN, [0, 0], 12),
      ]),
      { cap: 'round' },
    ),
    'main',
  ),
  part(filled(circle(0.085, [0, 0], 24)), 'accent'),
];

/* ---------- Trava de Cor: cadeado ---------- */

const SHACKLE: Point[] = [[-0.19, -0.06], ...arc(0.19, Math.PI, TAU, [0, -0.2], 16), [0.19, -0.06]];
/** Centro do corpo do cadeado (onde vai o selo de cores). */
export const LOCK_FACE: Point = [0, 0.17];

export const LOCK: PackSymbol = [
  part(lined(0.09, [SHACKLE], { cap: 'butt' }), 'light'),
  part(filled(chamfered(-0.31, -0.08, 0.31, 0.42, 0.07)), 'main'),
];
export const LOCK_ICON: PackSymbol = [
  ...LOCK,
  part(
    filled(circle(0.06, [0, 0.1], 18), [
      [-0.04, 0.12],
      [0.04, 0.12],
      [0.06, 0.28],
      [-0.06, 0.28],
    ]),
    'shade',
  ),
];
