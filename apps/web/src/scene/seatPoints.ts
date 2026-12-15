import { HELD_CARDS_POINT } from './avatar/dimensions';
import { SEAT_GAP, pointOnCircle, type Vec3 } from './seating';

/**
 * Onde ficam as mãos (o leque de cartas) do boneco sentado no ângulo `angle`: de onde as cartas
 * saem ao serem jogadas e para onde vão ao serem compradas.
 */
export function seatHandsPoint(angle: number, radius: number): Vec3 {
  const [, y, forward] = HELD_CARDS_POINT;
  return pointOnCircle(angle, radius + SEAT_GAP - forward, y);
}
