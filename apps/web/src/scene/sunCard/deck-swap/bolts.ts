import { alpha, corners, glow, noGlow, polyPath, type Point } from '../kit';
import { paintShape, type Layer } from '../paintShape';
import { BOLT_SHAPE } from '../shapes';
import { LILAC } from './colors';

/**
 * Raios da moldura: o raio comprido que desce do canto escuro de cima à direita, um raio
 * roxo menor atrás dele e o raio pequeno da lateral. Os de baixo são os mesmos girados 180°.
 */

const STREAK: readonly Point[] = [
  [400, 45],
  [455, 45],
  [394, 126],
  [414, 130],
  [355, 205],
  [372, 141],
  [340, 137],
];
/** Corte escuro fino dentro do raio comprido. */
const STREAK_SLASH: readonly Point[] = [
  [432, 58],
  [436, 60],
  [412, 98],
  [408, 96],
];
const SHADOW_BOLT: readonly Point[] = [
  [430, 175],
  [450, 175],
  [424, 212],
  [440, 214],
  [390, 254],
  [408, 220],
  [392, 218],
];
/** Fachos de luz finos e transparentes, paralelos ao raio comprido. */
const BEAMS: readonly (readonly Point[])[] = [
  [
    [452, 44],
    [462, 44],
    [380, 236],
    [374, 236],
  ],
  [
    [350, 236],
    [356, 236],
    [326, 300],
    [322, 300],
  ],
];
const STREAK_EDGE = '#8A4AD8';

function paintStreak(ctx: CanvasRenderingContext2D) {
  const path = polyPath(STREAK);
  ctx.save();
  ctx.lineJoin = 'miter';
  for (const beam of BEAMS) {
    ctx.fillStyle = alpha(LILAC.hex, 0.22);
    ctx.fill(polyPath(beam));
  }
  ctx.fillStyle = alpha('#7a3cc6', 0.85);
  ctx.fill(polyPath(SHADOW_BOLT));
  ctx.strokeStyle = STREAK_EDGE;
  ctx.lineWidth = 1.5;
  ctx.stroke(polyPath(SHADOW_BOLT));
  glow(ctx, LILAC.hex, 22);
  const gradient = ctx.createLinearGradient(455, 45, 355, 205);
  gradient.addColorStop(0, '#DCCFFF');
  gradient.addColorStop(0.5, '#B9A0F5');
  gradient.addColorStop(1, '#9C7AE8');
  ctx.fillStyle = gradient;
  ctx.fill(path);
  noGlow(ctx);
  ctx.strokeStyle = STREAK_EDGE;
  ctx.lineWidth = 4;
  ctx.stroke(path);
  ctx.fillStyle = alpha('#7a3cc6', 0.6);
  ctx.fill(polyPath(STREAK_SLASH));
  ctx.restore();
}

/** Raios compridos dos dois cantos escuros (pintados antes do fantasma). */
export function paintCornerStreaks(ctx: CanvasRenderingContext2D): void {
  corners(ctx, () => paintStreak(ctx));
}

const SIDE_BOLT_LAYERS: readonly Layer[] = [
  { grow: 0.08, paint: '#8F4FE0', glow: LILAC.hex, blur: 14 },
  {
    paint: (ctx) => {
      const gradient = ctx.createLinearGradient(0, -0.5, 0, 0.5);
      gradient.addColorStop(0, '#ffffff');
      gradient.addColorStop(1, '#C3AEFF');
      return gradient;
    },
  },
];

/** Raio pequeno da lateral, ao lado do entalhe da moldura (pintado por cima dela). */
export function paintSideBolts(ctx: CanvasRenderingContext2D): void {
  corners(ctx, () =>
    paintShape(ctx, BOLT_SHAPE, { at: [60, 196], size: 62, rotation: 0.42 }, SIDE_BOLT_LAYERS),
  );
}
