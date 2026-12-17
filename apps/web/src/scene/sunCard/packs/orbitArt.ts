import { centerGlow, paintRays } from '../background';
import { paintColorPie } from '../emblems';
import { CENTER, INK, alpha, glow, noGlow, seeded } from '../kit';
import { paintSparkle } from '../ornaments';
import { bigNumberLayers, paintShape } from '../paintShape';
import type { Palette } from '../palette';
import { textShape } from '../shapes';
import { TAU, polar } from './geometry';
import { GRAVITY_ARROW, PLANET, PLANET_TOP } from './orbitSymbols';
import { paintSymbol, part } from './symbol';

/** Desenhos do centro das cartas do Órbita que vão além de um símbolo. */

const GRAVITY_SIZE = 300;

/** Gravidade: a seta pesada esmaga um coringa (a pizza de cores) contra o planeta. */
export function paintGravity(ctx: CanvasRenderingContext2D, palette: Palette): void {
  const [cx, cy] = CENTER;
  centerGlow(ctx, CENTER, 230, palette.light, 0.7);
  paintSymbol(ctx, [part(PLANET, 'shade')], CENTER, GRAVITY_SIZE, palette);
  ctx.save();
  ctx.translate(cx, cy + PLANET_TOP[1] * GRAVITY_SIZE - 8);
  ctx.scale(1, 0.4);
  paintColorPie(ctx, [0, 0], 46);
  ctx.restore();
  paintSymbol(ctx, GRAVITY_ARROW, [cx, cy - 20], GRAVITY_SIZE, palette);
}

const MOON_RADIUS = 125;
/** Crateras: [x, y, raio], em proporção do raio da lua. */
const CRATERS = [
  [-0.35, -0.3, 0.22],
  [0.3, -0.1, 0.16],
  [-0.05, 0.38, 0.2],
  [0.42, 0.42, 0.1],
  [-0.5, 0.18, 0.09],
] as const;

/** Lua Cheia: a lua da cor da carta, com crateras e um halo. */
export function paintFullMoon(ctx: CanvasRenderingContext2D, palette: Palette): void {
  const [cx, cy] = CENTER;
  centerGlow(ctx, CENTER, MOON_RADIUS * 2, palette.light, 0.85);
  const body = ctx.createRadialGradient(cx - 40, cy - 40, 0, cx, cy, MOON_RADIUS);
  body.addColorStop(0, '#ffffff');
  body.addColorStop(0.45, palette.light);
  body.addColorStop(1, palette.hex);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, MOON_RADIUS, 0, TAU);
  ctx.lineWidth = 14;
  ctx.strokeStyle = INK;
  ctx.stroke();
  glow(ctx, palette.light, 40);
  ctx.fillStyle = body;
  ctx.fill();
  noGlow(ctx);
  for (const [dx, dy, r] of CRATERS) {
    const [x, y] = [cx + dx * MOON_RADIUS, cy + dy * MOON_RADIUS];
    ctx.beginPath();
    ctx.arc(x, y, r * MOON_RADIUS, 0, TAU);
    ctx.fillStyle = alpha(palette.dark, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r * MOON_RADIUS, 0.2, 1.9);
    ctx.lineWidth = 3;
    ctx.strokeStyle = alpha('#ffffff', 0.7);
    ctx.stroke();
  }
  ctx.restore();
  paintSparkle(ctx, [cx + 150, cy - 130], 14, palette.light);
  paintSparkle(ctx, [cx - 160, cy + 120], 10, palette.light);
}

const BLACKOUT_RADIUS = 140;
const FLICKERS = 5;

/** Apagão Solar: o sol apagado, com a luz piscando na borda e o "?" da cor escondida. */
export function paintSolarBlackout(ctx: CanvasRenderingContext2D, palette: Palette): void {
  const [cx, cy] = CENTER;
  paintRays(ctx, CENTER, 24, '#6B7BB0', 0.22, 320);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, BLACKOUT_RADIUS, 0, TAU);
  ctx.fillStyle = '#05060F';
  ctx.fill();
  ctx.lineWidth = 12;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = alpha(palette.light, 0.3);
  ctx.stroke();
  const random = seeded(3);
  ctx.lineCap = 'round';
  glow(ctx, palette.light, 18);
  ctx.strokeStyle = palette.light;
  for (let index = 0; index < FLICKERS; index += 1) {
    const start = random() * TAU;
    ctx.beginPath();
    ctx.arc(cx, cy, BLACKOUT_RADIUS, start, start + 0.15 + random() * 0.3);
    ctx.lineWidth = 3 + random() * 4;
    ctx.stroke();
  }
  ctx.restore();
  paintShape(
    ctx,
    textShape('?'),
    { at: [cx + 4, cy + 6], size: 200, skew: -0.08 },
    bigNumberLayers(palette),
  );
  paintSparkle(ctx, polar(CENTER, BLACKOUT_RADIUS + 6, -0.6), 16, palette.light);
}
