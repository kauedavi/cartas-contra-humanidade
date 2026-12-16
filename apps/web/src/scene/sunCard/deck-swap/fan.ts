import { paintRays } from '../background';
import { INK, alpha, glow, noGlow, type Point } from '../kit';
import { boltLayers, paintShape } from '../paintShape';
import type { Palette } from '../palette';
import { BOLT_SHAPE } from '../shapes';
import { FAN, FAN_SPARKS, type FanCard } from './fanLayout';
import { paintSpark } from './sparks';

/**
 * Leque de seis cartinhas embaixo do fantasma, pendurado como se ele as segurasse: as da
 * esquerda giram para um lado, as da direita para o outro. A rosa, na frente, está inclinada
 * em perspectiva e mostra a oval com o raio.
 */

const CARD = { w: 77, h: 98, radius: 8 } as const;
/** A oval da carta rosa segue a diagonal (de baixo à esquerda até em cima à direita). */
const OVAL_TILT = -Math.atan2(CARD.h, CARD.w);
const FEATURED_BOLT_TURN = Math.PI / 2 + OVAL_TILT;

function bodyPath(inset = 0): Path2D {
  const path = new Path2D();
  path.roundRect(
    -CARD.w / 2 + inset,
    -CARD.h / 2 + inset,
    CARD.w - inset * 2,
    CARD.h - inset * 2,
    Math.max(2, CARD.radius - inset * 0.6),
  );
  return path;
}

function paintFace(ctx: CanvasRenderingContext2D, { palette, isFeatured }: FanCard) {
  const body = bodyPath();
  const fill = ctx.createLinearGradient(-CARD.w / 2, -CARD.h / 2, CARD.w / 2, CARD.h / 2);
  fill.addColorStop(0, isFeatured ? '#5A2385' : palette.hex);
  fill.addColorStop(1, isFeatured ? '#2A0D4A' : palette.dark);
  ctx.fillStyle = fill;
  ctx.fill(body);
  ctx.save();
  ctx.clip(body);
  paintRays(ctx, [0, 0], 18, '#ffffff', 0.14, CARD.h);
  ctx.beginPath();
  if (isFeatured) {
    ctx.ellipse(0, 0, CARD.h * 0.5, CARD.w * 0.3, OVAL_TILT, 0, Math.PI * 2);
    const oval = ctx.createLinearGradient(-30, -20, 30, 20);
    oval.addColorStop(0, palette.light);
    oval.addColorStop(0.35, palette.hex);
    oval.addColorStop(1, palette.dark);
    ctx.fillStyle = oval;
    ctx.fill();
  } else {
    ctx.ellipse(-4, 0, CARD.w * 0.46, CARD.h * 0.4, 0, 0, Math.PI * 2);
  }
  ctx.strokeStyle = alpha(palette.light, 0.6);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgb(255 255 255 / 0.14)';
  ctx.beginPath();
  ctx.moveTo(-CARD.w / 2, -CARD.h / 2);
  ctx.lineTo(CARD.w * 0.1, -CARD.h / 2);
  ctx.lineTo(-CARD.w / 2, CARD.h * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function paintEdges(ctx: CanvasRenderingContext2D, palette: Palette) {
  const body = bodyPath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  ctx.stroke(body);
  glow(ctx, palette.hex, 12);
  ctx.strokeStyle = palette.light;
  ctx.lineWidth = 2.6;
  ctx.stroke(body);
  noGlow(ctx);
  ctx.strokeStyle = alpha(palette.light, 0.5);
  ctx.lineWidth = 1.2;
  ctx.stroke(bodyPath(6));
}

function paintFanCard(ctx: CanvasRenderingContext2D, card: FanCard) {
  const { palette, at, across, down, isFeatured } = card;
  ctx.save();
  ctx.transform(across[0] / CARD.w, across[1] / CARD.w, down[0] / CARD.h, down[1] / CARD.h, ...at);
  ctx.save();
  ctx.shadowColor = 'rgb(0 0 0 / 0.5)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  glow(ctx, palette.hex, 16);
  ctx.fillStyle = INK;
  ctx.fill(bodyPath(-2));
  ctx.restore();
  paintFace(ctx, card);
  paintEdges(ctx, palette);
  const corner: Point = [CARD.w / 2 - 12, CARD.h / 2 - 14];
  for (const [x, y] of [[-corner[0], -corner[1]], corner] as const) {
    paintShape(ctx, BOLT_SHAPE, { at: [x, y], size: 14, rotation: 0.2 }, boltLayers(palette));
  }
  paintShape(
    ctx,
    BOLT_SHAPE,
    { at: [0, 0], size: isFeatured ? 50 : 42, rotation: isFeatured ? FEATURED_BOLT_TURN : 0.15 },
    boltLayers(palette, 0.09),
  );
  ctx.restore();
}

/** O leque inteiro, com faíscas por cima. */
export function paintCardFan(ctx: CanvasRenderingContext2D): void {
  for (const card of FAN) paintFanCard(ctx, card);
  FAN_SPARKS.forEach(([points, color], index) =>
    paintSpark(ctx, points, 140 + index, { color, width: 1.6, branches: 2 }),
  );
}
