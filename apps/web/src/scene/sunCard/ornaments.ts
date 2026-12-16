import { CARD_H, CARD_W, glow, polyPath, seeded, alpha, type Point } from './kit';
import { paintBolt } from './paintShape';
import type { Palette } from './palette';

/** Enfeites das cartas: raios e brilhos espalhados e o céu estrelado. */

/** Brilhinho de 4 pontas (estrela pequena com brilho). */
export function paintSparkle(
  ctx: CanvasRenderingContext2D,
  [x, y]: Point,
  r: number,
  color: string,
) {
  const thin = r * 0.2;
  const path = polyPath([
    [x, y - r],
    [x + thin, y - thin],
    [x + r, y],
    [x + thin, y + thin],
    [x, y + r],
    [x - thin, y + thin],
    [x - r, y],
    [x - thin, y - thin],
  ]);
  ctx.save();
  glow(ctx, color, r * 1.6);
  ctx.fillStyle = '#ffffff';
  ctx.fill(path);
  ctx.restore();
}

/** Raios [x, y, tamanho, giro, opacidade] e brilhos [x, y, raio] da metade de cima. */
const DECOR_BOLTS = [
  [400, 68, 56, 0.42, 0.95],
  [458, 156, 36, 0.58, 0.85],
  [336, 40, 26, 0.28, 0.65],
  [296, 92, 18, 0.5, 0.5],
  [32, 306, 26, 0.12, 0.75],
] as const;
const DECOR_SPARKLES = [
  [312, 128, 9],
  [438, 262, 7],
  [372, 200, 6],
  [446, 40, 6],
] as const;

/** Raios e brilhos espalhados (quem chama repete girado na metade de baixo). */
export function paintDecor(ctx: CanvasRenderingContext2D, palette: Palette): void {
  for (const [x, y, size, rotation, opacity] of DECOR_BOLTS) {
    paintBolt(ctx, [x, y], size, rotation, palette, opacity);
  }
  for (const [x, y, r] of DECOR_SPARKLES) paintSparkle(ctx, [x, y], r, palette.light);
}

const NEBULA_COLORS = ['#9B5DE5', '#FF2E88', '#22D3EE', '#9B5DE5', '#FFB627'] as const;
const STAR_COUNT = 180;

/** Céu estrelado com nebulosas (coringa +4 e verso). */
export function paintSpace(ctx: CanvasRenderingContext2D, seed: number): void {
  const gradient = ctx.createRadialGradient(CARD_W / 2, CARD_H / 2, 0, CARD_W / 2, CARD_H / 2, 480);
  gradient.addColorStop(0, '#3d3196');
  gradient.addColorStop(0.45, '#1d1654');
  gradient.addColorStop(1, '#08061c');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  const random = seeded(seed);
  for (const color of NEBULA_COLORS) {
    const x = random() * CARD_W;
    const y = random() * CARD_H;
    const r = 120 + random() * 160;
    const nebula = ctx.createRadialGradient(x, y, 0, x, y, r);
    nebula.addColorStop(0, alpha(color, 0.26));
    nebula.addColorStop(1, alpha(color, 0));
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
  }
  ctx.save();
  ctx.fillStyle = '#ffffff';
  for (let index = 0; index < STAR_COUNT; index += 1) {
    ctx.globalAlpha = 0.2 + random() * 0.7;
    ctx.beginPath();
    ctx.arc(random() * CARD_W, random() * CARD_H, 0.5 + random() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  for (let index = 0; index < 8; index += 1) {
    paintSparkle(ctx, [random() * CARD_W, random() * CARD_H], 4 + random() * 6, '#cfd8ff');
  }
}
