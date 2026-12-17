import { centerGlow } from '../background';
import {
  CENTER,
  INK,
  alpha,
  glow,
  noGlow,
  polyPath,
  sampleCubic,
  seeded,
  type Point,
} from '../kit';
import { indexLayers, paintShape } from '../paintShape';
import type { Palette } from '../palette';
import { textShape } from '../shapes';
import { TAU, polar } from './geometry';
import { FIRE } from './theme';

/**
 * Erupção Solar: o sol da cor da carta com arcos de fogo saltando da borda e um jato que
 * leva junto os números (a carta descarta todos os números da mesma cor).
 */

const SUN_AT: Point = [CENTER[0] - 20, CENTER[1] + 50];
const SUN_RADIUS = 108;
/** Arcos de fogo: [ângulo na borda, meia abertura, altura]. */
const LOOPS = [
  [-2.5, 0.22, 60],
  [2.6, 0.2, 46],
  [0.55, 0.18, 50],
] as const;
/** Jato da erupção, saindo da borda de cima à direita. */
const JET = sampleCubic(
  [polar(SUN_AT, SUN_RADIUS * 0.9, -0.85), [330, 250], [360, 170], [420, 110]],
  24,
);
/** Números levados pelo jato: [dígito, posição no jato (0 a 1), tamanho, giro]. */
const FLYING_DIGITS = [
  ['3', 0.38, 54, -0.3],
  ['7', 0.66, 44, 0.25],
  ['9', 0.9, 34, -0.15],
] as const;
const SPOTS = 9;

function paintLoops(ctx: CanvasRenderingContext2D, palette: Palette) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const [angle, half, height] of LOOPS) {
    const from = polar(SUN_AT, SUN_RADIUS * 0.95, angle - half);
    const to = polar(SUN_AT, SUN_RADIUS * 0.95, angle + half);
    const peak = polar(SUN_AT, SUN_RADIUS + height * 2, angle);
    const path = new Path2D();
    path.moveTo(...from);
    path.quadraticCurveTo(peak[0], peak[1], to[0], to[1]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 20;
    ctx.stroke(path);
    glow(ctx, palette.light, 22);
    ctx.strokeStyle = palette.light;
    ctx.lineWidth = 13;
    ctx.stroke(path);
    noGlow(ctx);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke(path);
  }
  ctx.restore();
}

function paintJet(ctx: CanvasRenderingContext2D, palette: Palette) {
  const left: Point[] = [];
  const right: Point[] = [];
  JET.forEach((point, index) => {
    const next = JET[Math.min(index + 1, JET.length - 1)] ?? point;
    const previous = JET[Math.max(index - 1, 0)] ?? point;
    const angle = Math.atan2(next[1] - previous[1], next[0] - previous[0]);
    const width = 46 * (1 - index / JET.length) + 4;
    left.push(polar(point, width, angle - Math.PI / 2));
    right.push(polar(point, width, angle + Math.PI / 2));
  });
  const start = JET[0] ?? SUN_AT;
  const end = JET.at(-1) ?? SUN_AT;
  const fill = ctx.createLinearGradient(start[0], start[1], end[0], end[1]);
  fill.addColorStop(0, alpha('#ffffff', 0.95));
  fill.addColorStop(0.35, alpha(palette.light, 0.85));
  fill.addColorStop(1, alpha(FIRE.hex, 0.1));
  ctx.save();
  glow(ctx, palette.hex, 26);
  ctx.fillStyle = fill;
  ctx.fill(polyPath([...left, ...right.reverse()]));
  ctx.restore();
  for (const [digit, along, size, rotation] of FLYING_DIGITS) {
    const at = JET[Math.round(along * (JET.length - 1))] ?? end;
    paintShape(ctx, textShape(digit), { at, size, rotation, skew: -0.14 }, indexLayers(palette));
  }
}

function paintSun(ctx: CanvasRenderingContext2D, palette: Palette) {
  const [x, y] = SUN_AT;
  const body = ctx.createRadialGradient(x - 30, y - 30, 0, x, y, SUN_RADIUS);
  body.addColorStop(0, '#ffffff');
  body.addColorStop(0.35, palette.light);
  body.addColorStop(0.8, palette.hex);
  body.addColorStop(1, palette.dark);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, SUN_RADIUS, 0, TAU);
  ctx.lineWidth = 12;
  ctx.strokeStyle = INK;
  ctx.stroke();
  glow(ctx, palette.light, 34);
  ctx.fillStyle = body;
  ctx.fill();
  noGlow(ctx);
  ctx.clip();
  const random = seeded(5);
  ctx.fillStyle = alpha(palette.dark, 0.3);
  for (let index = 0; index < SPOTS; index += 1) {
    const spot = polar(SUN_AT, random() * SUN_RADIUS * 0.85, random() * TAU);
    ctx.beginPath();
    ctx.arc(spot[0], spot[1], 6 + random() * 12, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export function paintSolarFlare(ctx: CanvasRenderingContext2D, palette: Palette): void {
  centerGlow(ctx, SUN_AT, SUN_RADIUS * 2.2, palette.light, 0.8);
  paintLoops(ctx, palette);
  paintJet(ctx, palette);
  paintSun(ctx, palette);
}
