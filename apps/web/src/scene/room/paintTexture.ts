import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

/**
 * Texturas da sala pintadas num `<canvas>` (chão, tapete, pôsteres, telas, janela).
 * Cada uma é desenhada uma vez só e guardada: a sala pode ser montada de novo (ex.: ao trocar
 * a qualidade) sem repintar nada.
 */

export type Paint = (context: CanvasRenderingContext2D, width: number, height: number) => void;

interface PaintOptions {
  readonly width: number;
  readonly height: number;
  /** Quantas vezes a textura se repete na superfície (chão de tacos, por exemplo). */
  readonly repeat?: number;
}

const cache = new Map<string, CanvasTexture>();

/** Textura pintada por `paint`, guardada pela chave `key`. */
export function paintedTexture(key: string, options: PaintOptions, paint: Paint): CanvasTexture {
  const cached = cache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = options.width;
  canvas.height = options.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('O navegador não conseguiu desenhar a textura da sala.');
  paint(context, options.width, options.height);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  if (options.repeat !== undefined) {
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.repeat.set(options.repeat, options.repeat);
  }
  cache.set(key, texture);
  return texture;
}

/**
 * Sorteio com semente (mulberry32): estrelas, janelinhas acesas e tacos do chão saem
 * iguais em todos os PCs e a cada vez que a textura é pintada.
 */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
