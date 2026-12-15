import {
  centerGlow,
  paintFrame,
  paintGloss,
  paintGlowBackground,
  paintLensEdges,
  paintOuterRegions,
  paintPanelBorder,
  paintVignette,
  withPanel,
} from './background';
import { paintMiniCard, paintSunburst } from './emblems';
import {
  CENTER,
  INK,
  alpha,
  corners,
  hashOf,
  polyPath,
  regular,
  verticalGradient,
  type Point,
} from './kit';
import { paintDecor } from './ornaments';
import { bigNumberLayers, boltLayers, indexLayers, paintBolt, paintShape } from './paintShape';
import { COLOR_PALETTES, colorIcon, drawIcon, type Palette, type SunColor } from './palette';
import { BOLT_SHAPE, SHIELD, numberShape, reverseShape, ringSlashShape, textShape } from './shapes';

/** Carta colorida: número, Pular, Inverter ou +2. */
export type ColorFace =
  | { readonly kind: 'number'; readonly color: SunColor; readonly value: number }
  | { readonly kind: 'skip' | 'reverse' | 'drawTwo'; readonly color: SunColor };

const ITALIC = -0.14;

function paintDrawTwo(ctx: CanvasRenderingContext2D, [cx, cy]: Point, palette: Palette) {
  centerGlow(ctx, [cx, cy], 230, palette.light, 0.8);
  paintMiniCard(ctx, { at: [cx - 48, cy + 36], width: 150, height: 212, rotation: -0.22 }, palette);
  paintMiniCard(ctx, { at: [cx + 48, cy - 32], width: 150, height: 212, rotation: 0.16 }, palette);
}

/** Quatro raios saindo de trás do escudo, com a ponta virada para cada diagonal. */
const SKIP_BURST = [
  [-118, -128, (3 * Math.PI) / 4],
  [118, -128, (-3 * Math.PI) / 4],
  [-112, 138, Math.PI / 4],
  [112, 138, -Math.PI / 4],
] as const;
const SHIELD_SIZE = 300;

/** Pular: raios cruzados atrás de um escudo com o sinal de "proibido". */
function paintSkip(ctx: CanvasRenderingContext2D, [cx, cy]: Point, palette: Palette) {
  centerGlow(ctx, [cx, cy], 230, palette.light, 0.8);
  for (const [dx, dy, rotation] of SKIP_BURST) {
    paintShape(
      ctx,
      BOLT_SHAPE,
      { at: [cx + dx, cy + dy], size: 170, rotation },
      boltLayers(palette, 0.07),
    );
  }

  const sy = cy + 6;
  paintShape(ctx, { strokes: [], fills: [SHIELD] }, { at: [cx, sy], size: SHIELD_SIZE }, [
    { grow: 0.05, paint: INK, glow: palette.light, blur: 26 },
    { grow: 0.05, paint: INK, dx: 0.012, dy: 0.02 },
    { grow: 0.022, paint: palette.light },
    {
      paint: (c) =>
        verticalGradient(c, [
          [0, palette.hex],
          [0.55, palette.dark],
          [1, palette.deep],
        ]),
    },
  ]);
  ctx.save();
  ctx.translate(cx, sy);
  ctx.scale(SHIELD_SIZE, SHIELD_SIZE);
  const outline = polyPath(SHIELD);
  ctx.save();
  ctx.clip(outline);
  ctx.fillStyle = 'rgb(255 255 255 / 0.14)';
  ctx.fillRect(-0.5, -0.6, 0.5, 1.2);
  ctx.restore();
  ctx.scale(0.84, 0.84);
  ctx.lineJoin = 'miter';
  ctx.strokeStyle = alpha(palette.light, 0.75);
  ctx.lineWidth = 0.014;
  ctx.stroke(outline);
  ctx.restore();

  const badge: Point = [cx, sy - 8];
  paintShape(
    ctx,
    { strokes: [], fills: [regular(8, 0.5, Math.PI / 8)] },
    { at: badge, size: 150 },
    [
      { grow: 0.08, paint: INK },
      { grow: 0.035, paint: palette.light, glow: palette.light, blur: 12 },
      {
        paint: (c) =>
          verticalGradient(c, [
            [0, palette.dark],
            [1, palette.deep],
          ]),
      },
    ],
  );
  paintShape(ctx, ringSlashShape(), { at: badge, size: 160 }, [
    { grow: 0.09, paint: INK },
    {
      paint: (c) =>
        verticalGradient(
          c,
          [
            [0, '#ffffff'],
            [1, palette.light],
          ],
          -0.35,
          0.35,
        ),
    },
  ]);
}

function paintReverse(ctx: CanvasRenderingContext2D, at: Point, palette: Palette) {
  centerGlow(ctx, at, 220, palette.light, 0.8);
  paintShape(ctx, reverseShape(), { at, size: 330 }, [
    { grow: 0.075, paint: INK, glow: palette.light, blur: 28 },
    { grow: 0.075, paint: INK, dx: 0.012, dy: 0.02 },
    { grow: 0.028, paint: palette.dark },
    {
      paint: (c) =>
        verticalGradient(
          c,
          [
            [0, '#ffffff'],
            [0.45, palette.light],
            [1, palette.hex],
          ],
          -0.42,
          0.42,
        ),
    },
    { grow: -0.085, paint: 'rgb(255 255 255 / 0.6)', dx: -0.006, dy: -0.008, isStrokesOnly: true },
  ]);
}

function paintCenter(ctx: CanvasRenderingContext2D, palette: Palette, face: ColorFace) {
  switch (face.kind) {
    case 'number':
      paintSunburst(ctx, CENTER, 190, palette);
      paintShape(
        ctx,
        numberShape(face.value),
        { at: CENTER, size: 220, skew: ITALIC },
        bigNumberLayers(palette),
      );
      return;
    case 'drawTwo':
      return paintDrawTwo(ctx, CENTER, palette);
    case 'skip':
      return paintSkip(ctx, CENTER, palette);
    case 'reverse':
      return paintReverse(ctx, CENTER, palette);
  }
}

/** Índice do canto: o número ou símbolo, o ícone da cor (daltônicos) e um raio. */
function paintColorIndex(ctx: CanvasRenderingContext2D, palette: Palette, face: ColorFace) {
  switch (face.kind) {
    case 'number':
      paintShape(
        ctx,
        numberShape(face.value),
        { at: [64, 84], size: 76, skew: ITALIC },
        indexLayers(palette),
      );
      break;
    case 'drawTwo':
      paintShape(
        ctx,
        textShape('+2'),
        { at: [80, 84], size: 62, skew: ITALIC },
        indexLayers(palette),
      );
      break;
    case 'skip':
      paintShape(ctx, ringSlashShape(), { at: [62, 82], size: 84 }, indexLayers(palette, 0.12));
      break;
    case 'reverse':
      paintShape(ctx, reverseShape(), { at: [62, 82], size: 92 }, indexLayers(palette, 0.1));
      break;
  }
  drawIcon(ctx, colorIcon(face.color), [60, 168], 34, palette.light, 0.09);
  paintBolt(ctx, [54, 224], 32, -0.2, palette);
}

/** Frente de uma carta colorida. */
export function paintColorCard(ctx: CanvasRenderingContext2D, face: ColorFace): void {
  const palette = COLOR_PALETTES[face.color];
  paintFrame(ctx);
  withPanel(ctx, () => {
    paintGlowBackground(ctx, palette);
    paintOuterRegions(ctx, palette.deep, palette.light, hashOf(face.color));
    paintLensEdges(ctx, palette);
    paintVignette(ctx);
    corners(ctx, () => paintDecor(ctx, palette));
    paintCenter(ctx, palette, face);
    corners(ctx, () => paintColorIndex(ctx, palette, face));
    paintGloss(ctx);
  });
  paintPanelBorder(ctx, palette);
}
