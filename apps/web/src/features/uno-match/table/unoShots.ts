import type { UnoCard } from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import {
  SEAT_GAP,
  firstPersonShot,
  pointOnCircle,
  type CameraShot,
  type SunColor,
} from '@/scene/lite';
import type { UnoSeat } from './unoTableLayout';

/**
 * Câmera e efeitos curtos da mesa do SUN (RUV-8). A câmera fica na primeira pessoa durante a
 * mão; no fim da mão, olha para quem zerou; no fim da partida, dá voltas em volta do vencedor.
 */

/** Enquadramento da câmera para a fase atual. Com movimento reduzido, fica sempre no lugar. */
export function unoShotFor(
  view: UnoView,
  table: { readonly seats: readonly UnoSeat[]; readonly radius: number },
  isMotionReduced: boolean,
): CameraShot {
  const { phase } = view;
  const firstPerson = firstPersonShot(table.radius);
  if (isMotionReduced || (phase.kind !== 'handOver' && phase.kind !== 'gameOver')) {
    return firstPerson;
  }
  const winner = table.seats.find((seat) => seat.player.id === phase.winnerId);
  if (!winner) return firstPerson;
  const key = `${phase.kind}-${view.handNumber}`;
  if (phase.kind === 'handOver') {
    return {
      kind: 'fixed',
      id: key,
      position: pointOnCircle(winner.angle, table.radius - 1.1, 1.55),
      target: pointOnCircle(winner.angle, table.radius + SEAT_GAP, 1.2),
      mouseLook: false,
    };
  }
  return {
    kind: 'orbit',
    id: key,
    center: pointOnCircle(winner.angle, table.radius + SEAT_GAP, 1.1),
    radius: 2.1,
    height: 1.8,
    startAngle: winner.angle + Math.PI,
    speed: 0.35,
  };
}

/** A câmera saiu da cadeira? Então o boneco do próprio jogador aparece na cena. */
export function showsOwnPawn(shot: CameraShot): boolean {
  return shot.id !== firstPersonShot(0).id;
}

/** Onda de luz ao jogar uma carta especial: cor e tamanho final (em metros). */
export interface Burst {
  readonly color: SunColor | 'gold' | 'white';
  readonly size: number;
}

/** Efeito curto de cada carta especial; números não têm efeito. */
export function burstFor(card: UnoCard): Burst | null {
  switch (card.kind) {
    case 'number':
      return null;
    case 'skip':
    case 'reverse':
    case 'drawTwo':
      return { color: card.color, size: card.kind === 'drawTwo' ? 0.9 : 0.7 };
    case 'wild':
      return { color: 'white', size: 0.9 };
    case 'wildDrawFour':
      return { color: 'gold', size: 1.4 };
    case 'deckSwap':
      return { color: 'purple', size: 1.4 };
  }
}
