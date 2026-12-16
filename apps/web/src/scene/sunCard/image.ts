import { GHOST_PORTRAIT_SIZE, paintGhostBody, paintGhostGrin } from './deck-swap/portrait';
import { faceKey } from './faceKey';
import {
  paintCanvas,
  paintSunCardBack,
  paintSunCardFace,
  type CanvasSize,
  type SunCardFace,
} from './paint';

/**
 * Imagens das cartas do SUN para as telas 2D (mão, monte, painel), com o mesmo desenho da
 * mesa 3D. Cada face é pintada uma vez e guardada como imagem comprimida: o canvas pintado
 * é descartado, para não segurar memória em PCs fracos (o modo 2D existe para eles).
 */

/** WebP é bem menor que PNG; navegadores sem WebP devolvem PNG sozinhos. */
const IMAGE_TYPE = 'image/webp';
const IMAGE_QUALITY = 0.9;

const urls = new Map<string, string>();

function imageUrl(
  key: string,
  paint: (ctx: CanvasRenderingContext2D) => void,
  size?: CanvasSize,
): string {
  const existing = urls.get(key);
  if (existing) return existing;
  const url = paintCanvas(paint, size).toDataURL(IMAGE_TYPE, IMAGE_QUALITY);
  urls.set(key, url);
  return url;
}

/** Endereço (data URL) da frente da carta, igual à textura da mesa 3D. */
export function sunCardImageUrl(face: SunCardFace): string {
  return imageUrl(faceKey(face), (ctx) => paintSunCardFace(ctx, face));
}

/** Endereço (data URL) do verso das cartas do SUN. */
export function sunCardBackImageUrl(): string {
  return imageUrl('verso', paintSunCardBack);
}

/** Fantasma da Troca de Deck em duas camadas do mesmo tamanho: o corpo e o sorriso por cima. */
export function ghostPortraitUrls(): { readonly body: string; readonly grin: string } {
  return {
    body: imageUrl('fantasma-corpo', paintGhostBody, GHOST_PORTRAIT_SIZE),
    grin: imageUrl('fantasma-sorriso', paintGhostGrin, GHOST_PORTRAIT_SIZE),
  };
}
