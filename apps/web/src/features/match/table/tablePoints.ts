import { TABLE_HEIGHT, type CardColor, type Vec3 } from '@/scene/lite';

export { seatHandsPoint } from '@/scene/lite';

/**
 * Pontos fixos da mesa usados nas animações de cartas: os montes de compra
 * (as mãos de cada lugar vêm de `seatHandsPoint`, da cena).
 */

/** Montes de compra, ao lado da carta preta: brancas à esquerda de quem olha, pretas à direita. */
export const DECK_POINTS: Readonly<Record<CardColor, Vec3>> = {
  white: [-0.4, TABLE_HEIGHT, -0.06],
  black: [0.4, TABLE_HEIGHT, -0.06],
};

/** Tempo da carta preta indo do monte até a mão do Czar (depois ele a põe na mesa). */
export const BLACK_DRAW_S = 0.8;
