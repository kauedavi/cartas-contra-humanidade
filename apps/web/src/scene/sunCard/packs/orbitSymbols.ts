import type { Point } from '../kit';
import { SHIELD } from '../shapes';
import {
  TAU,
  arc,
  arrow,
  box,
  chamfered,
  circle,
  filled,
  joined,
  lined,
  placed,
  polar,
  star,
} from './geometry';
import { part, type PackSymbol } from './symbol';

/** Símbolos das cartas do Órbita: efeitos que ficam na mesa por várias vezes. */

/* ---------- Satélite: corpo, painéis solares e antena ---------- */

const SATELLITE_TILT = -0.35;
/** Cada painel tem três placas: os contornos escuros entre elas viram a grade. */
const PANEL_CELLS = [0, 1, 2].flatMap((i) => {
  const x = 0.18 + i * 0.105;
  return [box(x, -0.1, x + 0.095, 0.1), box(-x - 0.095, -0.1, -x, 0.1)];
});
const tilt = (shape: Parameters<typeof placed>[0]) => placed(shape, { rotation: SATELLITE_TILT });

export const SATELLITE: PackSymbol = [
  part(
    tilt(
      lined(0.04, [
        [
          [-0.2, 0],
          [0.2, 0],
        ],
        [
          [0, -0.13],
          [0, -0.27],
        ],
      ]),
    ),
    'light',
  ),
  part(tilt(filled(...PANEL_CELLS)), 'main'),
  part(tilt(filled(chamfered(-0.11, -0.13, 0.11, 0.13, 0.04))), 'light'),
  part(tilt(filled(circle(0.04, [0, -0.3], 14))), 'accent'),
];

/* ---------- Escudo Orbital ---------- */

export const ORBITAL_SHIELD: PackSymbol = [
  part(filled(SHIELD), 'main'),
  part(filled(star(4, 0.2, 0.06, [0, -0.02])), 'light'),
];

/* ---------- Gravidade: a seta pesada esmagando contra o planeta ---------- */

const PLANET_CENTER: Point = [0, 0.87];
const PLANET_RADIUS = 0.6;
/** Calota do planeta, aparecendo embaixo. */
export const PLANET = filled(arc(PLANET_RADIUS, -Math.PI + 0.6, -0.6, PLANET_CENTER, 20));
/** Topo do planeta (onde fica a carta esmagada). */
export const PLANET_TOP: Point = [0, PLANET_CENTER[1] - PLANET_RADIUS];
export const GRAVITY_ARROW: PackSymbol = [part(arrow([0, -0.5], [0, 0.18], 0.22, 0.32), 'main')];
export const GRAVITY_ICON: PackSymbol = [part(PLANET, 'shade'), ...GRAVITY_ARROW];

/* ---------- Constelação: três estrelas ligadas ---------- */

const STARS: readonly Point[] = [
  [-0.32, 0.22],
  [-0.02, -0.26],
  [0.34, 0.06],
];
const FAINT_STARS: readonly Point[] = [
  [0.28, -0.36],
  [-0.4, -0.18],
  [0.06, 0.4],
];

export const CONSTELLATION: PackSymbol = [
  part(lined(0.04, [[...STARS]], { cap: 'round' }), 'light'),
  part(filled(...FAINT_STARS.map((at) => circle(0.03, at, 10))), 'light'),
  part(filled(...STARS.map((at) => star(5, 0.15, 0.065, at))), 'main'),
];

/* ---------- Ícones dos cantos das cartas com arte própria ---------- */

/** Lua Cheia: disco com crateras. */
export const MOON_ICON: PackSymbol = [
  part(filled(circle(0.36)), 'main'),
  part(filled(circle(0.08, [-0.12, -0.1], 16), circle(0.06, [0.14, 0.12], 16)), 'shade'),
];

/** Sol Nascente: meio sol sobre o horizonte. */
export const RISING_SUN_ICON: PackSymbol = [
  part(
    lined(
      0.05,
      [-2.4, -1.95, -1.57, -1.19, -0.74].map((angle) => [
        polar([0, 0.14], 0.36, angle),
        polar([0, 0.14], 0.48, angle),
      ]),
      { cap: 'butt' },
    ),
    'light',
  ),
  part(filled(arc(0.3, Math.PI, TAU, [0, 0.14], 20)), 'main'),
  part(
    lined(0.06, [
      [
        [-0.48, 0.16],
        [0.48, 0.16],
      ],
    ]),
    'light',
  ),
];

/** Cometa: cabeça brilhante com a cauda para trás. */
const COMET_HEAD: Point = [0.18, -0.18];
export const COMET_ICON: PackSymbol = [
  part(
    joined(
      lined(0.07, [[COMET_HEAD, [-0.44, 0.3]]], { cap: 'round' }),
      lined(0.045, [
        [COMET_HEAD, [-0.26, 0.44]],
        [COMET_HEAD, [-0.46, 0.1]],
      ]),
    ),
    'light',
  ),
  part(filled(circle(0.15, COMET_HEAD, 24)), 'main'),
];
