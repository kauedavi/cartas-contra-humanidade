import { CanvasTexture, SRGBColorSpace } from 'three';
import { faceKey } from './faceKey';
import { INK, glow } from './kit';
import { COLOR_PALETTES, colorIcon, drawIcon, type SunColor } from './palette';
import {
  CARD_SIZE,
  paintCanvas,
  paintSunCardBack,
  paintSunCardFace,
  type CanvasSize,
  type SunCardFace,
} from './paint';

/**
 * Texturas das cartas do SUN para a mesa 3D, desenhadas em canvas com o visual próprio
 * (rascunho da etapa U0). Cada face é desenhada uma vez só e fica guardada: o baralho tem
 * cartas repetidas e todas as cópias usam a mesma textura. As telas 2D usam o mesmo desenho
 * como imagem (`image.ts`, sem Three.js).
 */
export type { SunCardFace } from './paint';
export type { SunColor } from './palette';
export { faceKey };

const BADGE_SIZE = 256;

const cache = new Map<string, CanvasTexture>();

function cached(
  key: string,
  paint: (ctx: CanvasRenderingContext2D) => void,
  size: CanvasSize = CARD_SIZE,
) {
  const existing = cache.get(key);
  if (existing) return existing;
  const texture = new CanvasTexture(paintCanvas(paint, size));
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  cache.set(key, texture);
  return texture;
}

/** Frente da carta (compartilhada por todas as cópias iguais). */
export function sunCardFaceTexture(face: SunCardFace): CanvasTexture {
  return cached(faceKey(face), (ctx) => paintSunCardFace(ctx, face));
}

/** Verso das cartas do SUN. */
export function sunCardBackTexture(): CanvasTexture {
  return cached('verso', paintSunCardBack);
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
