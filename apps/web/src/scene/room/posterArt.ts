import type { CanvasTexture } from 'three';
import { fitText } from '../canvasText';
import { paintedTexture } from './paintTexture';
import type { Poster } from './posterCatalog';

/** Proporção do pôster (largura / altura) e a resolução da textura. */
export const POSTER_ASPECT = 0.7;
const HEIGHT = 512;
const WIDTH = Math.round(HEIGHT * POSTER_ASPECT);
const MARGIN = 24;
const TITLE_FONT = (size: number) => `900 ${size}px Impact, 'Arial Black', sans-serif`;
const TITLE_BOX = { width: WIDTH - MARGIN * 2, height: 120 } as const;
const TITLE_SIZES = { maxFontSize: 52, minFontSize: 24, lineHeight: 1.05 } as const;

/** Textura do pôster: degradê, emoji gigante, título, frase e a "classificação". */
export function posterTexture(poster: Poster): CanvasTexture {
  return paintedTexture(`poster-${poster.id}`, { width: WIDTH, height: HEIGHT }, (context) => {
    const background = context.createLinearGradient(0, 0, 0, HEIGHT);
    background.addColorStop(0, poster.colors[0]);
    background.addColorStop(1, poster.colors[1]);
    context.fillStyle = background;
    context.fillRect(0, 0, WIDTH, HEIGHT);

    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = `150px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif`;
    context.fillText(poster.emoji, WIDTH / 2, HEIGHT * 0.36);

    paintTitle(context, poster);

    context.fillStyle = '#ffffff';
    context.font = 'italic 20px Georgia, serif';
    context.fillText(poster.tagline, WIDTH / 2, HEIGHT - 70, WIDTH - MARGIN * 2);

    context.font = '700 12px Arial, sans-serif';
    context.fillStyle = 'rgb(255 255 255 / 0.7)';
    context.fillText('CLASSIFICAÇÃO: DUVIDOSA · EM BREVE NUNCA', WIDTH / 2, HEIGHT - 28);
    context.strokeStyle = 'rgb(255 255 255 / 0.25)';
    context.lineWidth = 6;
    context.strokeRect(8, 8, WIDTH - 16, HEIGHT - 16);
  });
}

function paintTitle(context: CanvasRenderingContext2D, poster: Poster) {
  const fitted = fitText(poster.title, TITLE_BOX, TITLE_SIZES, (size) => {
    context.font = TITLE_FONT(size);
    return (text) => context.measureText(text).width;
  });
  context.font = TITLE_FONT(fitted.fontSize);
  context.fillStyle = poster.ink;
  context.shadowColor = 'rgb(0 0 0 / 0.6)';
  context.shadowOffsetY = 3;
  const lineHeight = fitted.fontSize * TITLE_SIZES.lineHeight;
  const top = HEIGHT * 0.68 - ((fitted.lines.length - 1) * lineHeight) / 2;
  fitted.lines.forEach((line, index) => {
    context.fillText(line, WIDTH / 2, top + index * lineHeight);
  });
  context.shadowColor = 'transparent';
  context.shadowOffsetY = 0;
}
