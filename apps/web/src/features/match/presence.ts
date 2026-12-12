import type { Presence } from '@cah/protocol';

/**
 * Presença do jogador local (para onde olha, se segura as cartas, qual carta está em foco),
 * do jeito que vai pela rede. Os valores do olhar são arredondados: movimentos mínimos do
 * mouse não viram mensagens, e os outros bonecos suavizam o resto.
 */

/** Passo do arredondamento do olhar (1/20 da tela). */
const LOOK_STEP = 0.05;

export interface PresenceInput {
  /** Mouse na tela (-1 a 1), ou `null` quando o olhar não segue o mouse (2D, cenas). */
  readonly pointer: { readonly x: number; readonly y: number } | null;
  readonly isHoldingCards: boolean;
  readonly hover: number | null;
}

export function presenceOf({ pointer, isHoldingCards, hover }: PresenceInput): Presence {
  return {
    lookX: pointer ? roundLook(pointer.x) : 0,
    lookY: pointer ? roundLook(pointer.y) : 0,
    hands: isHoldingCards ? 'holding' : 'resting',
    hover: isHoldingCards ? hover : null,
  };
}

export function isSamePresence(a: Presence, b: Presence): boolean {
  return a.lookX === b.lookX && a.lookY === b.lookY && a.hands === b.hands && a.hover === b.hover;
}

function roundLook(value: number): number {
  const clamped = Math.min(1, Math.max(-1, value));
  // `+ 0` troca o -0 por 0 (o arredondamento de valores negativos pequenos dá -0).
  return Math.round(clamped / LOOK_STEP) * LOOK_STEP + 0;
}
