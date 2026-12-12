import {
  HELD_CARDS_POINT,
  SEAT_GAP,
  TABLE_HEIGHT,
  pointOnCircle,
  type CardColor,
  type Vec3,
} from '@/scene/lite';

/**
 * Pontos fixos da mesa usados nas animações de cartas: os montes de compra
 * e as mãos de cada lugar (de onde as cartas saem e para onde vão).
 */

/** Montes de compra, ao lado da carta preta: brancas à esquerda de quem olha, pretas à direita. */
export const DECK_POINTS: Readonly<Record<CardColor, Vec3>> = {
  white: [-0.4, TABLE_HEIGHT, -0.06],
  black: [0.4, TABLE_HEIGHT, -0.06],
};

/** Tempo da carta preta indo do monte até a mão do Czar (depois ele a põe na mesa). */
export const BLACK_DRAW_S = 0.8;

/** Onde ficam as mãos (o leque de cartas) do boneco sentado no ângulo `angle`. */
export function seatHandsPoint(angle: number, radius: number): Vec3 {
  const [, y, forward] = HELD_CARDS_POINT;
  return pointOnCircle(angle, radius + SEAT_GAP - forward, y);
}
