import { INK, verticalGradient, type Point } from '../kit';
import { indexLayers, paintShape, type Layer } from '../paintShape';
import { GOLD, type Palette } from '../palette';
import type { Shape } from '../shapes';
import { SILVER } from './theme';

/**
 * Símbolos das cartas dos pacotes: formas pintadas em camadas, como os símbolos das cartas
 * base (contorno escuro com brilho, volume, corpo em degradê e reflexo). Cada parte tem um tom.
 */

/** Tom de uma parte: a cor da carta, escuro, dourado (detalhes) ou prata. */
export type Tone = 'main' | 'shade' | 'accent' | 'light';

export interface SymbolPart {
  readonly shape: Shape;
  readonly tone: Tone;
}

/** Símbolo de uma carta: as partes são pintadas de trás para a frente. */
export type PackSymbol = readonly SymbolPart[];

export function part(shape: Shape, tone: Tone = 'main'): SymbolPart {
  return { shape, tone };
}

/** Onde o símbolo é pintado: grande no centro ou pequeno no índice dos cantos. */
export type SymbolScale = 'center' | 'index';

const OUTLINE: Readonly<Record<SymbolScale, number>> = { center: 0.065, index: 0.1 };

function toneColors(tone: Tone, palette: Palette): Palette {
  switch (tone) {
    case 'main':
    case 'shade':
      return palette;
    case 'accent':
      return palette === GOLD ? SILVER : GOLD;
    case 'light':
      return SILVER;
  }
}

/** Camadas do símbolo grande (como a seta do Inverter). */
function brightLayers(palette: Palette, outline: number): Layer[] {
  return [
    { grow: outline, paint: INK, glow: palette.light, blur: 26 },
    { grow: outline, paint: INK, dx: 0.012, dy: 0.02 },
    { grow: outline * 0.4, paint: palette.dark },
    {
      paint: (c) =>
        verticalGradient(
          c,
          [
            [0, '#ffffff'],
            [0.45, palette.light],
            [1, palette.hex],
          ],
          -0.45,
          0.45,
        ),
    },
    { grow: -0.045, paint: 'rgb(255 255 255 / 0.5)', dx: -0.005, dy: -0.007, isStrokesOnly: true },
  ];
}

/** Partes escuras (máscara, pupila): corpo fundo com borda neon. */
function shadeLayers(palette: Palette, outline: number): Layer[] {
  return [
    { grow: outline, paint: INK, glow: palette.light, blur: 18 },
    { grow: outline * 0.4, paint: palette.dark },
    {
      paint: (c) =>
        verticalGradient(
          c,
          [
            [0, palette.dark],
            [1, palette.deep],
          ],
          -0.45,
          0.45,
        ),
    },
  ];
}

function layersFor(tone: Tone, palette: Palette, scale: SymbolScale): Layer[] {
  const colors = toneColors(tone, palette);
  const outline = OUTLINE[scale];
  if (tone === 'shade') return shadeLayers(colors, outline);
  return scale === 'center' ? brightLayers(colors, outline) : indexLayers(colors, outline);
}

/** Pinta o símbolo centrado em `at`, com `size` pixels por "em". */
export function paintSymbol(
  ctx: CanvasRenderingContext2D,
  symbol: PackSymbol,
  at: Point,
  size: number,
  palette: Palette,
  scale: SymbolScale = 'center',
): void {
  for (const { shape, tone } of symbol) {
    paintShape(ctx, shape, { at, size }, layersFor(tone, palette, scale));
  }
}
