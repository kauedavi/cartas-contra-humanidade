import { paintCanvas, type CanvasSize } from '../sunCard/paint';
import { CARD_FONT, INK, glow, noGlow } from '../sunCard/kit';
import { COLOR_PALETTES } from '../sunCard/palette';

/**
 * Pintura do número "com defeito" (glitch): o texto em neon, duas cópias deslocadas em ciano e
 * rosa (separação de cores), fatias que escorregam para o lado e linhas de varredura.
 * As camadas são desenhadas uma vez por texto; cada quadro só recorta e cola.
 */

export const GLITCH_CANVAS: CanvasSize = { w: 512, h: 256 };
const FONT_SIZE = 190;
/** O texto ocupa no máximo esta fração da largura (o resto é para o brilho e os deslocamentos). */
const MAX_TEXT_WIDTH = 0.8;
const GLOW_BLUR = 26;
const OUTLINE_WIDTH = 14;
const SCANLINE_GAP = 6;
const SCANLINE_HEIGHT = 2;

/** O texto já desenhado: a camada principal e as duas da separação de cores. */
export interface GlitchLayers {
  readonly main: HTMLCanvasElement;
  readonly left: HTMLCanvasElement;
  readonly right: HTMLCanvasElement;
}

export function paintGlitchLayers(text: string, color: string): GlitchLayers {
  return {
    main: paintCanvas((ctx) => paintNeonText(ctx, text, color), GLITCH_CANVAS),
    left: paintCanvas((ctx) => paintFlatText(ctx, text, COLOR_PALETTES.cyan.hex), GLITCH_CANVAS),
    right: paintCanvas((ctx) => paintFlatText(ctx, text, COLOR_PALETTES.pink.hex), GLITCH_CANVAS),
  };
}

/**
 * Um quadro do glitch. `intensity` (0 a 1) aumenta a separação de cores, a chance de "surto"
 * e o tamanho das fatias. `random` entra como parâmetro: o quadro parado usa um valor fixo.
 * Devolve quanto o número todo deve tremer para o lado (-1 a 1), para acompanhar o surto.
 */
export function paintGlitchFrame(
  ctx: CanvasRenderingContext2D,
  layers: GlitchLayers,
  intensity: number,
  random: () => number,
): number {
  const { w, h } = GLITCH_CANVAS;
  ctx.clearRect(0, 0, w, h);
  const isBurst = random() < 0.12 + intensity * 0.35;
  const split = (2 + intensity * 10) * (isBurst ? 2 : 1) * (0.4 + random() * 0.6);

  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.85;
  ctx.drawImage(layers.left, -split, 0);
  ctx.drawImage(layers.right, split, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.drawImage(layers.main, 0, 0);

  if (isBurst) slideSlices(ctx, layers.main, intensity, random);
  paintScanlines(ctx);
  return isBurst ? (random() - 0.5) * 2 : 0;
}

/** Fatias horizontais do número escorregam para o lado. */
function slideSlices(
  ctx: CanvasRenderingContext2D,
  main: HTMLCanvasElement,
  intensity: number,
  random: () => number,
): void {
  const { w, h } = GLITCH_CANVAS;
  const count = 1 + Math.floor(random() * (2 + intensity * 5));
  for (let index = 0; index < count; index += 1) {
    const sliceHeight = 6 + random() * 30;
    const top = random() * (h - sliceHeight);
    const shift = (random() - 0.5) * 2 * (10 + intensity * 50);
    ctx.clearRect(0, top, w, sliceHeight);
    ctx.drawImage(main, 0, top, w, sliceHeight, shift, top, w, sliceHeight);
  }
}

function paintScanlines(ctx: CanvasRenderingContext2D): void {
  const { w, h } = GLITCH_CANVAS;
  ctx.globalCompositeOperation = 'destination-out';
  ctx.globalAlpha = 0.3;
  for (let top = 0; top < h; top += SCANLINE_GAP) ctx.fillRect(0, top, w, SCANLINE_HEIGHT);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

/** Fonte grossa das cartas, diminuída se o texto não couber na largura. */
function setFont(ctx: CanvasRenderingContext2D, text: string): void {
  ctx.font = `900 ${FONT_SIZE}px ${CARD_FONT}`;
  const width = ctx.measureText(text).width;
  const fitted = Math.min(FONT_SIZE, (FONT_SIZE * GLITCH_CANVAS.w * MAX_TEXT_WIDTH) / width);
  ctx.font = `900 ${Math.floor(fitted)}px ${CARD_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
}

function paintNeonText(ctx: CanvasRenderingContext2D, text: string, color: string): void {
  const x = GLITCH_CANVAS.w / 2;
  const y = GLITCH_CANVAS.h / 2;
  setFont(ctx, text);
  ctx.lineJoin = 'round';
  ctx.lineWidth = OUTLINE_WIDTH;
  ctx.strokeStyle = INK;
  ctx.strokeText(text, x, y);
  const gradient = ctx.createLinearGradient(0, y - FONT_SIZE / 2, 0, y + FONT_SIZE / 2);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(0.45, color);
  gradient.addColorStop(1, color);
  glow(ctx, color, GLOW_BLUR);
  ctx.fillStyle = gradient;
  ctx.fillText(text, x, y);
  noGlow(ctx);
}

function paintFlatText(ctx: CanvasRenderingContext2D, text: string, color: string): void {
  setFont(ctx, text);
  ctx.fillStyle = color;
  ctx.fillText(text, GLITCH_CANVAS.w / 2, GLITCH_CANVAS.h / 2);
}
