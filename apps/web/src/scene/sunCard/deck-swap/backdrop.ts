import { paintRays } from '../background';
import { CARD_H, CARD_W, alpha, seeded, type Point } from '../kit';
import { paintSparkle } from '../ornaments';
import { LILAC, NIGHT } from './colors';

/**
 * Fundo: roxo escuro em toda a carta, um brilho magenta em volta do fantasma, cantos quase
 * pretos (em cima à direita e embaixo à esquerda) e estrelas. Cores tiradas do desenho original.
 */

const GLOW_CENTER: Point = [250, 300];
const GLOW_REACH = 300;
const DARK_CORNERS: readonly Point[] = [
  [CARD_W, 0],
  [0, CARD_H],
];
const DARK_REACH = 270;
const STAR_COUNT = 120;
const SPARKLE_COUNT = 7;
const STAR_SEED = 77;

function paintGlowField(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#33165F';
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  const [cx, cy] = GLOW_CENTER;
  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, GLOW_REACH);
  gradient.addColorStop(0, '#8E3DBC');
  gradient.addColorStop(0.4, '#772DA0');
  gradient.addColorStop(0.5, '#5B2488');
  gradient.addColorStop(0.62, '#441D70');
  gradient.addColorStop(0.9, '#371766');
  gradient.addColorStop(1, alpha('#33165F', 0));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  const bottom = ctx.createLinearGradient(0, 540, 0, CARD_H);
  bottom.addColorStop(0, alpha('#1D1240', 0));
  bottom.addColorStop(1, alpha('#1D1240', 0.6));
  ctx.fillStyle = bottom;
  ctx.fillRect(0, 540, CARD_W, CARD_H - 540);
}

function paintDarkCorners(ctx: CanvasRenderingContext2D) {
  for (const [x, y] of DARK_CORNERS) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, DARK_REACH);
    gradient.addColorStop(0, alpha(NIGHT, 0.95));
    gradient.addColorStop(0.55, alpha(NIGHT, 0.7));
    gradient.addColorStop(1, alpha(NIGHT, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
  }
}

function paintStars(ctx: CanvasRenderingContext2D) {
  const random = seeded(STAR_SEED);
  ctx.save();
  ctx.fillStyle = '#EADFFF';
  for (let index = 0; index < STAR_COUNT; index += 1) {
    ctx.globalAlpha = 0.12 + random() * 0.6;
    ctx.beginPath();
    ctx.arc(random() * CARD_W, random() * CARD_H, 0.4 + random() * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  for (let index = 0; index < SPARKLE_COUNT; index += 1) {
    paintSparkle(ctx, [random() * CARD_W, random() * CARD_H], 2.5 + random() * 3.5, LILAC.light);
  }
}

/** Fundo inteiro da carta (antes da lente, dos raios e do fantasma). */
export function paintBackdrop(ctx: CanvasRenderingContext2D): void {
  paintGlowField(ctx);
  paintDarkCorners(ctx);
  paintRays(ctx, GLOW_CENTER, 40, LILAC.light, 0.13, 380);
  paintStars(ctx);
}
