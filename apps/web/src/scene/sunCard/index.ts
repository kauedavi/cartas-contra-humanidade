import { CanvasTexture, SRGBColorSpace } from 'three';
import { paintColorCard, type ColorFace } from './colorFaces';
import { faceKey } from './faceKey';
import { CARD_H, CARD_W, INK, glow } from './kit';
import { COLOR_PALETTES, colorIcon, drawIcon, type SunColor } from './palette';
import { paintBackCard, paintWildCard, paintWildDrawFourCard } from './specialFaces';

/**
 * Texturas das cartas do SUN para a mesa 3D, desenhadas em canvas com o visual próprio
 * (rascunho da etapa U0). Cada face é desenhada uma vez só e fica guardada: o baralho tem
 * cartas repetidas e todas as cópias usam a mesma textura.
 *
 * A face tem o mesmo formato da carta do motor (sem o id): a cena não conhece as regras.
 */
export type SunCardFace = ColorFace | { readonly kind: 'wild' | 'wildDrawFour' };
export type { SunColor } from './palette';
export { faceKey };

const BADGE_SIZE = 256;

const cache = new Map<string, CanvasTexture>();

function cached(
  key: string,
  paint: (ctx: CanvasRenderingContext2D) => void,
  size = { w: CARD_W, h: CARD_H },
) {
  const existing = cache.get(key);
  if (existing) return existing;
  const canvas = document.createElement('canvas');
  canvas.width = size.w;
  canvas.height = size.h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('O navegador não conseguiu desenhar a carta do SUN.');
  paint(ctx);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  cache.set(key, texture);
  return texture;
}

/** Frente da carta (compartilhada por todas as cópias iguais). */
export function sunCardFaceTexture(face: SunCardFace): CanvasTexture {
  return cached(faceKey(face), (ctx) => {
    switch (face.kind) {
      case 'wild':
        return paintWildCard(ctx);
      case 'wildDrawFour':
        return paintWildDrawFourCard(ctx);
      default:
        return paintColorCard(ctx, face);
    }
  });
}

/** Verso das cartas do SUN. */
export function sunCardBackTexture(): CanvasTexture {
  return cached('verso', paintBackCard);
}

/** Selo redondo com o ícone da cor (gota, coração, sol, estrela), para mostrar a cor atual. */
export function sunColorBadgeTexture(color: SunColor): CanvasTexture {
  const palette = COLOR_PALETTES[color];
  const half = BADGE_SIZE / 2;
  return cached(
    `selo-${color}`,
    (ctx) => {
      glow(ctx, palette.hex, 30);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(half, half, half * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 12;
      ctx.strokeStyle = palette.hex;
      ctx.stroke();
      drawIcon(ctx, colorIcon(color), [half, half], half * 0.9, palette.light, 0.05);
    },
    { w: BADGE_SIZE, h: BADGE_SIZE },
  );
}

/** Tom neon de cada cor (para luzes e anéis da mesa). */
export function sunColorHex(color: SunColor): string {
  return COLOR_PALETTES[color].hex;
}
