import { centerGlow } from '../background';
import {
  CARD_W,
  CENTER,
  INK,
  alpha,
  glow,
  noGlow,
  polyPath,
  sampleCubic,
  type Point,
} from '../kit';
import { paintSparkle } from '../ornaments';
import { COLOR_PALETTES, GOLD, SUN_COLORS, SUN_ORANGE, type Palette } from '../palette';
import { TAU, polar } from './geometry';

/** Sol Nascente e Cometa: as cartas sem cor do Órbita com céu próprio. */

/* ---------- Sol Nascente ---------- */

const HORIZON_Y = 430;
const RISING_RADIUS = 135;
const RISING_RAYS = 16;
/** Faixas cortadas na parte de baixo do sol: [altura acima do horizonte, espessura]. */
const SUN_STRIPES = [
  [70, 5],
  [46, 8],
  [24, 11],
] as const;
const REFLECTIONS = [14, 32, 54, 80] as const;

function paintColorRays(ctx: CanvasRenderingContext2D, at: Point) {
  ctx.save();
  for (let index = 0; index < RISING_RAYS; index += 1) {
    const color = SUN_COLORS[index % SUN_COLORS.length] ?? 'yellow';
    const start = Math.PI + (index / RISING_RAYS) * Math.PI;
    const end = start + (Math.PI / RISING_RAYS) * 0.55;
    const fade = ctx.createRadialGradient(at[0], at[1], RISING_RADIUS, at[0], at[1], 420);
    fade.addColorStop(0, alpha(COLOR_PALETTES[color].hex, 0.75));
    fade.addColorStop(1, alpha(COLOR_PALETTES[color].hex, 0));
    ctx.fillStyle = fade;
    ctx.fill(polyPath([at, polar(at, 600, start), polar(at, 600, end)]));
  }
  ctx.restore();
}

function paintHalfSun(ctx: CanvasRenderingContext2D, [x, y]: Point) {
  const body = ctx.createLinearGradient(0, y - RISING_RADIUS, 0, y);
  body.addColorStop(0, '#ffffff');
  body.addColorStop(0.35, GOLD.light);
  body.addColorStop(0.7, GOLD.hex);
  body.addColorStop(1, SUN_ORANGE.hex);
  const disc = new Path2D();
  disc.arc(x, y, RISING_RADIUS, Math.PI, TAU);
  disc.closePath();
  ctx.save();
  ctx.lineWidth = 12;
  ctx.strokeStyle = INK;
  ctx.stroke(disc);
  glow(ctx, GOLD.light, 40);
  ctx.fillStyle = body;
  ctx.fill(disc);
  noGlow(ctx);
  ctx.clip(disc);
  ctx.fillStyle = alpha(INK, 0.85);
  for (const [height, thickness] of SUN_STRIPES) {
    ctx.fillRect(x - RISING_RADIUS, y - height, RISING_RADIUS * 2, thickness);
  }
  ctx.restore();
}

/**
 * Sol Nascente: meio sol nascendo no horizonte, com raios nas quatro cores (a cor escolhida
 * vira "coringa" por uma volta) e o reflexo embaixo.
 */
export function paintRisingSun(ctx: CanvasRenderingContext2D, palette: Palette): void {
  const at: Point = [CENTER[0], HORIZON_Y];
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, CARD_W, HORIZON_Y);
  ctx.clip();
  paintColorRays(ctx, at);
  centerGlow(ctx, at, 280, GOLD.light, 0.75);
  ctx.restore();
  paintHalfSun(ctx, at);
  ctx.save();
  glow(ctx, palette.light, 18);
  ctx.strokeStyle = palette.light;
  ctx.lineCap = 'round';
  REFLECTIONS.forEach((depth, index) => {
    const half = RISING_RADIUS * (1 - index * 0.2);
    ctx.globalAlpha = 0.85 - index * 0.17;
    ctx.lineWidth = 6 - index;
    ctx.beginPath();
    ctx.moveTo(at[0] - half, HORIZON_Y + depth);
    ctx.lineTo(at[0] + half, HORIZON_Y + depth);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(40, HORIZON_Y);
  ctx.lineTo(CARD_W - 40, HORIZON_Y);
  ctx.stroke();
  noGlow(ctx);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

/* ---------- Cometa ---------- */

const COMET_HEAD: Point = [318, 278];
/** Caudas: [ponto de controle 1, ponto de controle 2, fim, largura, cor]. */
const TAILS = [
  [[250, 330], [180, 400], [70, 560], 40, '#ffffff'],
  [[240, 300], [150, 340], [40, 420], 24, GOLD.light],
] as const;
const TAIL_STEPS = 24;
const TAIL_SPARKLES: readonly (readonly [number, number, number])[] = [
  [196, 410, 9],
  [140, 470, 7],
  [130, 360, 6],
  [96, 520, 5],
];

function paintTail(
  ctx: CanvasRenderingContext2D,
  curve: readonly [Point, Point, Point, Point],
  width: number,
  color: string,
) {
  const points = sampleCubic(curve, TAIL_STEPS);
  const left: Point[] = [];
  const right: Point[] = [];
  points.forEach((point, index) => {
    const next = points[Math.min(index + 1, points.length - 1)] ?? point;
    const previous = points[Math.max(index - 1, 0)] ?? point;
    const angle = Math.atan2(next[1] - previous[1], next[0] - previous[0]);
    const half = width * (1 - index / points.length) + 1;
    left.push(polar(point, half, angle - Math.PI / 2));
    right.push(polar(point, half, angle + Math.PI / 2));
  });
  const end = curve[3];
  const fill = ctx.createLinearGradient(COMET_HEAD[0], COMET_HEAD[1], end[0], end[1]);
  fill.addColorStop(0, alpha(color, 0.95));
  fill.addColorStop(1, alpha(color, 0));
  ctx.save();
  glow(ctx, color, 22);
  ctx.fillStyle = fill;
  ctx.fill(polyPath([...left, ...right.reverse()]));
  ctx.restore();
}

/** Cometa: cabeça gelada e brilhante, com a cauda longa varrendo a carta. */
export function paintComet(ctx: CanvasRenderingContext2D, palette: Palette): void {
  for (const [c1, c2, end, width, color] of TAILS) {
    paintTail(ctx, [COMET_HEAD, c1, c2, end], width, color);
  }
  paintTail(ctx, [COMET_HEAD, [250, 340], [170, 420], [60, 590]], 28, palette.light);
  for (const [x, y, r] of TAIL_SPARKLES) paintSparkle(ctx, [x, y], r, palette.light);
  centerGlow(ctx, COMET_HEAD, 120, palette.light, 0.9);
  const [x, y] = COMET_HEAD;
  const core = ctx.createRadialGradient(x - 10, y - 10, 0, x, y, 44);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.5, palette.light);
  core.addColorStop(1, palette.hex);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 44, 0, TAU);
  ctx.lineWidth = 10;
  ctx.strokeStyle = INK;
  ctx.stroke();
  glow(ctx, '#ffffff', 30);
  ctx.fillStyle = core;
  ctx.fill();
  ctx.restore();
  paintSparkle(ctx, [x + 20, y - 22], 18, '#ffffff');
}
