import type { Point } from '../kit';
import type { Palette } from '../palette';

/**
 * Cores e pontos de referência da carta Troca de Deck. As medidas vêm do desenho original
 * do usuário (864 × 1152) e foram convertidas para o canvas das cartas (500 × 700).
 */

/** Neon lilás da moldura, das curvas da lente e dos raios grandes. */
export const LILAC: Palette = {
  hex: '#B86CF2',
  light: '#EBCBFF',
  dark: '#6A2BB5',
  deep: '#2A0F57',
};

/** Ciano-menta do fantasma: rosto, aro da cabeça e contorno das garras. */
export const SPIRIT: Palette = {
  hex: '#3FE3EE',
  light: '#D8FFFA',
  dark: '#1A9AAE',
  deep: '#0B3C4D',
};

/** Verde-água da quinta cartinha do leque (não é uma cor do jogo, só do desenho). */
export const TEAL: Palette = {
  hex: '#2DD4BF',
  light: '#B5FFF2',
  dark: '#0F766E',
  deep: '#073B38',
};

/** Roxo quase preto dos cantos sem brilho e da cabeça do fantasma. */
export const NIGHT = '#150B33';
/** Magenta da sombra das pontas do sol e das curvas. */
export const MAGENTA = '#C53EE6';

/** Centro e raio da cabeça redonda do fantasma (a parte de baixo fica atrás das cartas). */
export const HEAD_CENTER: Point = [250, 347];
export const HEAD_RADIUS = 122;
/** Ponto de referência do rosto (os olhos e a boca ficam na metade de cima da cabeça). */
export const FACE_CENTER: Point = [250, 340];
/** Centro do sol pontudo atrás da cabeça. */
export const STAR_CENTER: Point = [250, 348];
