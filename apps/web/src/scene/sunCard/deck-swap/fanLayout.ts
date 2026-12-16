import type { Point } from '../kit';
import { COLOR_PALETTES, SUN_ORANGE, type Palette } from '../palette';
import { TEAL } from './colors';

/** Medidas do leque de cartinhas (tiradas do desenho original, no canvas 500 × 700). */

export interface FanCard {
  readonly palette: Palette;
  readonly at: Point;
  /** Lado de cima (largura) e lado esquerdo (altura) da carta já girada/inclinada. */
  readonly across: Point;
  readonly down: Point;
  readonly isFeatured?: boolean;
}

function card(palette: Palette, at: Point, across: Point, down: Point): FanCard {
  return { palette, at, across, down };
}

/**
 * De trás para a frente (a laranja fica embaixo de todas, a rosa por cima), com o centro e
 * os lados medidos no desenho original.
 */
export const FAN: readonly FanCard[] = [
  card(SUN_ORANGE, [324, 495], [61.4, -48.5], [64.3, 66.6]),
  card(TEAL, [289, 504], [67.2, -32.8], [42.9, 80]),
  card(COLOR_PALETTES.yellow, [266, 512], [72.8, -18.1], [25.2, 100.9]),
  card(COLOR_PALETTES.cyan, [230.5, 506], [75, -1.3], [1.8, 106]),
  card(COLOR_PALETTES.purple, [201.4, 485.8], [82.9, 18.5], [-17.1, 94.2]),
  {
    ...card(COLOR_PALETTES.pink, [172.75, 469.75], [65.7, 16.7], [-58.5, 83.5]),
    isFeatured: true,
  },
];

/** Faíscas por cima do leque: [pontos, cor]. */
export const FAN_SPARKS: readonly (readonly [readonly Point[], string])[] = [
  [
    [
      [176, 418],
      [172, 445],
      [176, 470],
      [170, 495],
      [174, 520],
    ],
    '#8EF6FF',
  ],
  [
    [
      [112, 500],
      [96, 494],
      [80, 502],
    ],
    '#FF7AD1',
  ],
  [
    [
      [118, 516],
      [104, 530],
      [90, 532],
    ],
    '#FF7AD1',
  ],
  [
    [
      [150, 528],
      [142, 548],
      [128, 560],
    ],
    '#E7A6FF',
  ],
  [
    [
      [266, 446],
      [270, 426],
      [264, 406],
    ],
    '#FFD36B',
  ],
  [
    [
      [296, 446],
      [300, 426],
      [294, 410],
    ],
    '#FFB25C',
  ],
  [
    [
      [372, 470],
      [392, 462],
      [410, 470],
    ],
    '#E7A6FF',
  ],
  [
    [
      [380, 520],
      [400, 528],
      [416, 520],
    ],
    '#FFB25C',
  ],
  [
    [
      [250, 560],
      [242, 580],
      [248, 598],
    ],
    '#8EF6FF',
  ],
  [
    [
      [300, 556],
      [310, 576],
    ],
    '#8EF6FF',
  ],
];
