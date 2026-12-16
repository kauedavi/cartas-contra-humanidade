import { CARD_FONT, INK, alpha, glow, noGlow, polyPath, type Point } from '../kit';
import { LILAC } from './colors';
import { capGradient, paintText, type TextLayer } from './text';

/** Placa do título ("DECK SWAP" + "TROCA DE DECK") e o letreiro do rodapé. */

/** Placa inclinada como itálico, com a aba do subtítulo embaixo. */
const PLATE: readonly Point[] = [
  [140, 41],
  [384, 41],
  [361, 93],
  [331, 93],
  [320, 115],
  [178, 115],
  [166, 93],
  [117, 93],
];
const LABEL_FONT = 'Arial, "Helvetica Neue", sans-serif';
const LABEL_COLOR = '#CBB9EF';
const ITALIC = -0.2;

const TITLE_LAYERS: readonly TextLayer[] = [
  { stroke: 6.5, paint: INK, glow: '#A24DFF', blur: 14 },
  { stroke: 6.5, paint: alpha(INK, 0.8), dx: 1.2, dy: 2.6 },
  {
    paint: (ctx, cap) =>
      capGradient(ctx, cap, [
        [0, '#ffffff'],
        [0.45, '#E4F0FF'],
        [0.55, '#D2BEFF'],
        [1, '#B98BF5'],
      ]),
  },
];

const LABEL_LAYERS: readonly TextLayer[] = [
  { stroke: 3, paint: alpha(INK, 0.8) },
  { paint: LABEL_COLOR },
];

function paintPlate(ctx: CanvasRenderingContext2D) {
  const path = polyPath(PLATE);
  ctx.save();
  ctx.lineJoin = 'miter';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.stroke(path);
  const fill = ctx.createLinearGradient(0, 41, 0, 115);
  fill.addColorStop(0, '#4E2394');
  fill.addColorStop(0.55, '#351471');
  fill.addColorStop(1, '#260D55');
  ctx.fillStyle = fill;
  ctx.fill(path);
  ctx.save();
  ctx.clip(path);
  ctx.fillStyle = 'rgb(255 255 255 / 0.05)';
  ctx.fillRect(100, 41, 300, 22);
  ctx.restore();
  glow(ctx, LILAC.hex, 14);
  ctx.strokeStyle = '#CF7FF5';
  ctx.lineWidth = 3.2;
  ctx.stroke(path);
  noGlow(ctx);
  ctx.strokeStyle = 'rgb(255 255 255 / 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke(path);
  ctx.restore();
}

/** Placa do título com "DECK SWAP" e o subtítulo "TROCA DE DECK". */
export function paintBanner(ctx: CanvasRenderingContext2D): void {
  paintPlate(ctx);
  paintText(
    ctx,
    'DECK SWAP',
    { at: [251, 68], family: CARD_FONT, weight: 900, capHeight: 28, width: 212, skew: ITALIC },
    TITLE_LAYERS,
  );
  paintText(
    ctx,
    'TROCA DE DECK',
    { at: [249, 102], family: LABEL_FONT, weight: 700, capHeight: 10.5, width: 126 },
    LABEL_LAYERS,
  );
}

/** Letreiro "SPECIAL / ESPECIAL" na aba do rodapé. */
export function paintFooter(ctx: CanvasRenderingContext2D): void {
  paintText(
    ctx,
    'SPECIAL / ESPECIAL',
    { at: [250, 672], family: LABEL_FONT, weight: 700, capHeight: 11.5, width: 156, spacing: 0.4 },
    LABEL_LAYERS,
  );
}
