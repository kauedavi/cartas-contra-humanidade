import { glow, type Point } from '../kit';

/**
 * Letreiros da carta (título, "SWAP", rodapé) pintados em camadas, como os números do SUN:
 * contorno com brilho, volume, corpo em degradê. As letras são espremidas para caber na largura.
 */

export interface TextLayer {
  /** Espessura do contorno; sem ela, a camada preenche as letras. */
  readonly stroke?: number;
  /** Cor fixa ou degradê feito na hora (de -capHeight/2 a +capHeight/2). */
  readonly paint: string | ((ctx: CanvasRenderingContext2D, capHeight: number) => CanvasGradient);
  readonly glow?: string;
  readonly blur?: number;
  readonly dx?: number;
  readonly dy?: number;
}

export interface TextPlacement {
  /** Centro das letras maiúsculas. */
  readonly at: Point;
  readonly family: string;
  readonly weight: number;
  /** Altura das maiúsculas, em pixels. */
  readonly capHeight: number;
  /** Largura máxima: se o texto for mais largo, as letras são espremidas. */
  readonly width: number;
  /** Inclinação de itálico (negativo inclina para a direita). */
  readonly skew?: number;
  readonly spacing?: number;
}

/** Altura das maiúsculas em relação ao tamanho da fonte (Arial e Arial Black). */
const CAP_RATIO = 0.716;

function applyFont(ctx: CanvasRenderingContext2D, placement: TextPlacement) {
  ctx.font = `${placement.weight} ${placement.capHeight / CAP_RATIO}px ${placement.family}`;
  ctx.letterSpacing = `${placement.spacing ?? 0}px`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
}

function squeezeFor(ctx: CanvasRenderingContext2D, text: string, placement: TextPlacement) {
  ctx.save();
  applyFont(ctx, placement);
  const width = ctx.measureText(text).width;
  ctx.restore();
  return width > placement.width ? placement.width / width : 1;
}

/** Linha de texto pintada camada por camada. */
export function paintText(
  ctx: CanvasRenderingContext2D,
  text: string,
  placement: TextPlacement,
  layers: readonly TextLayer[],
): void {
  const squeeze = squeezeFor(ctx, text, placement);
  const baseline = placement.capHeight / 2;
  for (const layer of layers) {
    ctx.save();
    ctx.translate(placement.at[0] + (layer.dx ?? 0), placement.at[1] + (layer.dy ?? 0));
    ctx.transform(1, 0, placement.skew ?? 0, 1, 0, 0);
    ctx.scale(squeeze, 1);
    applyFont(ctx, placement);
    if (layer.glow) glow(ctx, layer.glow, layer.blur ?? 12);
    const paint =
      typeof layer.paint === 'string' ? layer.paint : layer.paint(ctx, placement.capHeight);
    if (layer.stroke) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = layer.stroke;
      ctx.strokeStyle = paint;
      ctx.strokeText(text, 0, baseline);
    } else {
      ctx.fillStyle = paint;
      ctx.fillText(text, 0, baseline);
    }
    ctx.restore();
  }
}

/** Degradê vertical que cobre a altura das maiúsculas. */
export function capGradient(
  ctx: CanvasRenderingContext2D,
  capHeight: number,
  stops: readonly (readonly [number, string])[],
): CanvasGradient {
  const gradient = ctx.createLinearGradient(0, -capHeight / 2, 0, capHeight / 2);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  return gradient;
}
