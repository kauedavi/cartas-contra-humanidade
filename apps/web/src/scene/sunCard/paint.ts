import { paintColorCard, type ColorFace } from './colorFaces';
import { paintDeckSwapCard } from './deck-swap/paintDeckSwapCard';
import { CARD_H, CARD_W } from './kit';
import type { PackFace } from './packs/faces';
import { isPackFace, paintPackCard } from './packs/paintPackCard';
import { paintBackCard, paintWildCard, paintWildDrawFourCard } from './specialFaces';

/**
 * Face de uma carta do SUN: o mesmo formato da carta do motor (sem o id), porque a cena não
 * conhece as regras. `deckSwap` (Troca de Deck) é uma carta especial sem cor, como o +4; as
 * cartas dos pacotes (seção 2.7) têm desenho próprio (`packs/`).
 */
export type SunCardFace =
  ColorFace | PackFace | { readonly kind: 'wild' | 'wildDrawFour' | 'deckSwap' };

export interface CanvasSize {
  readonly w: number;
  readonly h: number;
}

export const CARD_SIZE: CanvasSize = { w: CARD_W, h: CARD_H };

/** Um canvas novo do tamanho pedido, já pintado. Sem Three.js: serve à mesa 3D e às telas 2D. */
export function paintCanvas(
  paint: (ctx: CanvasRenderingContext2D) => void,
  size: CanvasSize = CARD_SIZE,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size.w;
  canvas.height = size.h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('O navegador não conseguiu desenhar a carta do SUN.');
  paint(ctx);
  return canvas;
}

/** Pinta a frente da carta (500 × 700). */
export function paintSunCardFace(ctx: CanvasRenderingContext2D, face: SunCardFace): void {
  if (isPackFace(face)) return paintPackCard(ctx, face);
  switch (face.kind) {
    case 'wild':
      return paintWildCard(ctx);
    case 'wildDrawFour':
      return paintWildDrawFourCard(ctx);
    case 'deckSwap':
      return paintDeckSwapCard(ctx);
    default:
      return paintColorCard(ctx, face);
  }
}

/** Pinta o verso das cartas do SUN (500 × 700). */
export function paintSunCardBack(ctx: CanvasRenderingContext2D): void {
  paintBackCard(ctx);
}
