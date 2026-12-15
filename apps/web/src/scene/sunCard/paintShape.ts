import { INK, glow, mix, polyPath, verticalGradient, type Point } from './kit';
import type { Palette } from './palette';
import { BOLT_SHAPE, STROKE_WIDTH, type Shape } from './shapes';

/**
 * Uma camada da pintura em camadas: o mesmo esqueleto repintado mais grosso ou mais fino,
 * com outra cor. Assim saem o brilho, o contorno, o volume (3D), o corpo e o reflexo.
 * Medidas em "em" (proporção do tamanho da forma).
 */
export interface Layer {
  /** Quanto o traço engrossa (negativo afina). */
  readonly grow?: number;
  /** Cor fixa ou um degradê feito na hora (em unidades da forma). */
  readonly paint: string | ((ctx: CanvasRenderingContext2D) => CanvasGradient);
  readonly glow?: string;
  readonly blur?: number;
  readonly dx?: number;
  readonly dy?: number;
  /** Só os traços (sem os preenchimentos). */
  readonly isStrokesOnly?: boolean;
}

interface Placement {
  readonly at: Point;
  readonly size: number;
  /** Inclinação de itálico. */
  readonly skew?: number;
  readonly rotation?: number;
}

/** Pinta a forma em camadas, centrada em `at`, com altura `size` em pixels. */
export function paintShape(
  ctx: CanvasRenderingContext2D,
  shape: Shape,
  { at, size, skew = 0, rotation = 0 }: Placement,
  layers: readonly Layer[],
): void {
  const strokes = shape.strokes.map((stroke) => ({
    path: polyPath(stroke.points, stroke.isClosed ?? false),
    width: stroke.width ?? STROKE_WIDTH,
    cap: stroke.cap ?? 'square',
  }));
  const fills = shape.fills.map((points) => polyPath(points));
  for (const layer of layers) {
    ctx.save();
    ctx.translate(at[0] + (layer.dx ?? 0) * size, at[1] + (layer.dy ?? 0) * size);
    ctx.rotate(rotation);
    ctx.transform(1, 0, skew, 1, 0, 0);
    ctx.scale(size, size);
    ctx.lineJoin = 'miter';
    ctx.miterLimit = 2.2;
    if (layer.glow) glow(ctx, layer.glow, layer.blur ?? 18);
    const paint = typeof layer.paint === 'string' ? layer.paint : layer.paint(ctx);
    ctx.strokeStyle = paint;
    ctx.fillStyle = paint;
    const grow = layer.grow ?? 0;
    for (const stroke of strokes) {
      const width = stroke.width + grow;
      if (width <= 0) continue;
      ctx.lineCap = stroke.cap;
      ctx.lineWidth = width;
      ctx.stroke(stroke.path);
    }
    if (grow >= 0 && !layer.isStrokesOnly) {
      for (const fill of fills) {
        ctx.fill(fill);
        if (grow > 0) {
          ctx.lineWidth = grow;
          ctx.stroke(fill);
        }
      }
    }
    ctx.restore();
  }
}

/* ---------- Receitas de camadas ---------- */

/** Número grande do centro: contorno com brilho, volume, corpo em degradê e reflexo. */
export function bigNumberLayers(palette: Palette): Layer[] {
  return [
    { grow: 0.15, paint: INK, glow: palette.light, blur: 30 },
    { grow: 0.15, paint: INK, dx: 0.03, dy: 0.045 },
    { grow: 0.065, paint: palette.dark },
    {
      paint: (ctx) =>
        verticalGradient(ctx, [
          [0, '#ffffff'],
          [0.42, palette.light],
          [0.58, mix(palette.light, palette.hex, 0.55)],
          [1, palette.hex],
        ]),
    },
    { grow: -0.12, paint: 'rgb(255 255 255 / 0.55)', dx: -0.01, dy: -0.014 },
  ];
}

/** Índice dos cantos (número ou símbolo pequeno). */
export function indexLayers(palette: Palette, outline = 0.17): Layer[] {
  return [
    { grow: outline, paint: INK, glow: palette.hex, blur: 12 },
    { grow: outline, paint: INK, dx: 0.02, dy: 0.035 },
    {
      paint: (ctx) =>
        verticalGradient(ctx, [
          [0, '#ffffff'],
          [0.5, palette.light],
          [1, mix(palette.light, palette.hex, 0.45)],
        ]),
    },
    {
      grow: -0.125,
      paint: 'rgb(255 255 255 / 0.5)',
      dx: -0.008,
      dy: -0.01,
      isStrokesOnly: true,
    },
  ];
}

export function boltLayers(palette: Palette, outline = 0.1): Layer[] {
  return [
    { grow: outline, paint: INK, glow: palette.light, blur: 16 },
    {
      paint: (ctx) =>
        verticalGradient(ctx, [
          [0, '#ffffff'],
          [1, palette.light],
        ]),
    },
  ];
}

/** Raio (⚡) com brilho. */
export function paintBolt(
  ctx: CanvasRenderingContext2D,
  at: Point,
  size: number,
  rotation: number,
  palette: Palette,
  opacity = 1,
): void {
  ctx.save();
  ctx.globalAlpha = opacity;
  paintShape(ctx, BOLT_SHAPE, { at, size, rotation }, boltLayers(palette));
  ctx.restore();
}
