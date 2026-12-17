import { centerGlow } from '../background';
import { paintMiniCard } from '../emblems';
import { CENTER, INK, alpha, glow, polyPath, seeded, type Point } from '../kit';
import { bigNumberLayers, paintShape } from '../paintShape';
import type { Palette } from '../palette';
import { textShape } from '../shapes';
import { TAU, polar } from './geometry';
import { paintSupernovaBurst } from './identity';
import { COIN, EYE } from './supernovaSymbols';
import { paintSymbol } from './symbol';

/** Desenhos do centro das cartas do Supernova que vão além de um símbolo. */

const ITALIC = -0.14;

/** +6, +10 e Dobro: o número gigante ocupando quase a carta toda, na frente da explosão. */
export function paintGiantText(
  ctx: CanvasRenderingContext2D,
  text: string,
  size: number,
  palette: Palette,
): void {
  paintSupernovaBurst(ctx, palette);
  paintShape(
    ctx,
    textShape(text),
    { at: [CENTER[0] - 6, CENTER[1]], size, skew: ITALIC },
    bigNumberLayers(palette),
  );
}

/** Mão Aberta: as cartas da mão viradas para cima e o olho que vê todas. */
export function paintOpenHand(ctx: CanvasRenderingContext2D, palette: Palette): void {
  paintSupernovaBurst(ctx, palette);
  const [cx, cy] = CENTER;
  for (const [dx, rotation] of [
    [-70, -0.32],
    [0, 0],
    [70, 0.32],
  ] as const) {
    paintMiniCard(
      ctx,
      { at: [cx + dx, cy - 70 + Math.abs(dx) * 0.25], width: 92, height: 128, rotation },
      palette,
    );
  }
  paintSymbol(ctx, EYE, [cx, cy + 70], 290, palette);
}

/** Imposto Solar: uma pilha de moedas com o sol cunhado. */
export function paintSolarTax(ctx: CanvasRenderingContext2D, palette: Palette): void {
  const [cx, cy] = CENTER;
  centerGlow(ctx, CENTER, 230, palette.light, 0.6);
  paintSymbol(ctx, COIN, [cx - 96, cy + 92], 150, palette);
  paintSymbol(ctx, COIN, [cx + 100, cy + 80], 170, palette);
  paintSymbol(ctx, COIN, [cx, cy - 20], 300, palette);
}

/* ---------- Chuva de Meteoros ---------- */

/** Direção da queda: de cima à direita para baixo à esquerda. */
const FALL: Point = [-0.55, 0.835];
const METEORS = [
  { head: [226, 430], radius: 60, tail: 300 },
  { head: [362, 262], radius: 40, tail: 210 },
  { head: [130, 236], radius: 30, tail: 160 },
] as const;
const ROCK_POINTS = 11;
const CRATERS = [
  [-0.3, -0.2, 0.22],
  [0.25, 0.12, 0.16],
] as const;

function paintMeteor(
  ctx: CanvasRenderingContext2D,
  [x, y]: Point,
  radius: number,
  length: number,
  palette: Palette,
  seed: number,
) {
  const [fx, fy] = FALL;
  const end: Point = [x - fx * length, y - fy * length];
  const wing = (sign: number): Point => [x - fy * radius * sign, y + fx * radius * sign];
  const tail = ctx.createLinearGradient(x, y, end[0], end[1]);
  tail.addColorStop(0, alpha('#ffffff', 0.95));
  tail.addColorStop(0.25, alpha(palette.light, 0.8));
  tail.addColorStop(0.6, alpha(palette.hex, 0.4));
  tail.addColorStop(1, alpha(palette.hex, 0));
  ctx.save();
  glow(ctx, palette.hex, 24);
  ctx.fillStyle = tail;
  ctx.fill(polyPath([wing(1), end, wing(-1)]));
  ctx.restore();
  centerGlow(ctx, [x, y], radius * 2, palette.light, 0.7);

  const random = seeded(seed);
  const rock = polyPath(
    Array.from({ length: ROCK_POINTS }, (_, i) =>
      polar([x, y], radius * (0.82 + random() * 0.18), (i / ROCK_POINTS) * TAU),
    ),
  );
  // A luz vem da frente da queda: o lado que bate no ar fica em brasa.
  const body = ctx.createRadialGradient(
    x + fx * radius * 0.45,
    y + fy * radius * 0.45,
    radius * 0.1,
    x,
    y,
    radius,
  );
  body.addColorStop(0, palette.light);
  body.addColorStop(0.5, palette.dark);
  body.addColorStop(1, palette.deep);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 7;
  ctx.strokeStyle = INK;
  ctx.stroke(rock);
  ctx.fillStyle = body;
  ctx.fill(rock);
  ctx.fillStyle = alpha(INK, 0.45);
  for (const [dx, dy, r] of CRATERS) {
    ctx.beginPath();
    ctx.arc(x + dx * radius, y + dy * radius, r * radius, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** Chuva de Meteoros: três pedras em brasa caindo na diagonal. */
export function paintMeteorShower(ctx: CanvasRenderingContext2D, palette: Palette): void {
  centerGlow(ctx, CENTER, 260, palette.light, 0.35);
  METEORS.forEach(({ head, radius, tail }, index) => {
    paintMeteor(ctx, head, radius, tail, palette, index + 7);
  });
}
