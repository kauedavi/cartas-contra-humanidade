import { CARD_H, CARD_W, INK, alpha, glow, noGlow, polyPath, type Point } from '../kit';
import { LILAC } from './colors';

/**
 * Moldura de neon da Troca de Deck: faixa grossa por fora (com um degrau no topo, encostando
 * no título, e cortada pela aba escura do rodapé) e linha fina por dentro, que vira um raio
 * nas laterais (o entalhe ao lado do raio pequeno).
 */

/** Borda externa da faixa: o desenho do centro fica dentro dela. */
const CLIP = { x: 22, y: 24, w: 456, h: 656, radius: 20 } as const;
const BAND = { left: 25, top: 27, right: 475, bottom: 677, radius: 17 } as const;
const INNER = { left: 38, top: 43, right: 462, bottom: 662, radius: 12 } as const;
/** Aba do rodapé: topo, cantos de cima e onde as rampas tocam a faixa. */
const FOOTER = { top: 654, left: 166, right: 334, rampLeft: 152, rampRight: 350 } as const;
/** Onde a linha fina some atrás da aba do rodapé. */
const INNER_GAP = { left: 156, right: 344 } as const;
const BAND_COLOR = '#B061E2';
const DARK_FILL = '#181334';

/** Entalhe em raio da lateral esquerda, de cima para baixo (o da direita é ele girado). */
const NOTCH: readonly Point[] = [
  [38, 140],
  [25, 150],
  [37, 168],
  [37, 200],
  [45, 203],
  [29, 240],
  [29, 298],
  [38, 306],
];
const turn = ([x, y]: Point): Point => [CARD_W - x, CARD_H - y];

/** Listras inclinadas entre a faixa e o título. */
const HATCH_X = [182, 197, 212, 227] as const;

export function frameClipPath(): Path2D {
  const path = new Path2D();
  path.roundRect(CLIP.x, CLIP.y, CLIP.w, CLIP.h, CLIP.radius);
  return path;
}

function bandPath(): Path2D {
  const { left: l, top: t, right: r, bottom: b, radius } = BAND;
  const path = new Path2D();
  path.moveTo(245, t);
  path.arcTo(l, t, l, b, radius);
  path.arcTo(l, b, r, b, radius);
  path.lineTo(FOOTER.rampLeft, b);
  path.lineTo(FOOTER.left, FOOTER.top);
  path.lineTo(FOOTER.right, FOOTER.top);
  path.lineTo(FOOTER.rampRight, b);
  path.arcTo(r, b, r, t, radius);
  path.arcTo(r, t, l, t, radius);
  path.lineTo(296, t);
  path.lineTo(266, INNER.top - 2);
  path.lineTo(256, INNER.top - 2);
  path.closePath();
  return path;
}

/** Linha fina, aberta embaixo (atrás da aba do rodapé). */
function innerPath(): Path2D {
  const { left: l, top: t, right: r, bottom: b, radius } = INNER;
  const path = new Path2D();
  path.moveTo(INNER_GAP.left, b);
  path.arcTo(l, b, l, t, radius);
  for (const [x, y] of [...NOTCH].reverse()) path.lineTo(x, y);
  path.arcTo(l, t, r, t, radius);
  path.arcTo(r, t, r, b, radius);
  for (const [x, y] of [...NOTCH].reverse().map(turn)) path.lineTo(x, y);
  path.arcTo(r, b, l, b, radius);
  path.lineTo(INNER_GAP.right, b);
  return path;
}

function paintDarkPockets(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = alpha(DARK_FILL, 0.85);
  const pocket: readonly Point[] = [...NOTCH.slice(1, -1), [BAND.left, 300]];
  ctx.fill(polyPath(pocket));
  ctx.fill(polyPath(pocket.map(turn)));
  ctx.fillStyle = DARK_FILL;
  ctx.fill(
    polyPath([
      [FOOTER.left, FOOTER.top],
      [FOOTER.right, FOOTER.top],
      [FOOTER.rampRight, BAND.bottom + 4],
      [FOOTER.rampLeft, BAND.bottom + 4],
    ]),
  );
}

function paintHatch(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = alpha(LILAC.light, 0.5);
  for (const x of HATCH_X) {
    const stripe: readonly Point[] = [
      [x, 40],
      [x + 7, 40],
      [x + 15, 30.5],
      [x + 8, 30.5],
    ];
    ctx.fill(polyPath(stripe));
  }
}

/** Faixa e linha fina da moldura (pintadas por cima do desenho do centro). */
export function paintFrameLines(ctx: CanvasRenderingContext2D): void {
  const band = bandPath();
  const inner = innerPath();
  ctx.save();
  ctx.lineJoin = 'round';
  paintDarkPockets(ctx);
  paintHatch(ctx);
  ctx.strokeStyle = alpha(INK, 0.6);
  ctx.lineWidth = 5;
  ctx.stroke(inner);
  glow(ctx, LILAC.hex, 10);
  ctx.strokeStyle = alpha('#C877F5', 0.9);
  ctx.lineWidth = 2.2;
  ctx.stroke(inner);
  noGlow(ctx);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.stroke(band);
  glow(ctx, LILAC.hex, 14);
  ctx.strokeStyle = BAND_COLOR;
  ctx.lineWidth = 6.5;
  ctx.stroke(band);
  noGlow(ctx);
  ctx.strokeStyle = alpha('#E0A6FF', 0.6);
  ctx.lineWidth = 1.6;
  ctx.stroke(band);
  ctx.restore();
}
