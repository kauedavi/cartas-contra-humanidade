import { findEffect, type UnoEffect } from '../effects';
import type { PlayerId } from '../players';
import type { ActionContext, UnoGameState, UnoPlayNote, UnoTurn } from '../state';
import { giveCards } from './deck';

/**
 * Uma jogada (ou passagem de vez) sendo resolvida, passo a passo: `state` tem as mãos e o
 * monte já atualizados, `turn` é a vez sendo montada (efeitos, acúmulo, cor) e `notes` junta o
 * que a mesa precisa ver. A vez só vai para `state.phase` em `commit`.
 */
export interface Resolution {
  readonly state: UnoGameState;
  readonly turn: UnoTurn;
  readonly notes: readonly UnoPlayNote[];
  /**
   * As mãos mudaram de dono (7, 0, Troca de Deck, Buraco Negro): ninguém pode ser pego no
   * "SUN!" por uma mão que não escolheu.
   */
  readonly handsMixed: boolean;
}

export const resolutionOf = (state: UnoGameState, turn: UnoTurn): Resolution => ({
  state,
  turn,
  notes: [],
  handsMixed: false,
});

/** O estado com a vez montada na fase. */
export const commit = (res: Resolution): UnoGameState => ({ ...res.state, phase: res.turn });

export function addNotes(res: Resolution, ...notes: readonly UnoPlayNote[]): Resolution {
  return notes.length === 0 ? res : { ...res, notes: [...res.notes, ...notes] };
}

/** Troca os efeitos da mesa. */
export function updateEffects(
  res: Resolution,
  update: (effects: readonly UnoEffect[]) => readonly UnoEffect[],
): Resolution {
  return { ...res, turn: { ...res.turn, effects: update(res.turn.effects) } };
}

/** `playerId` compra `count` cartas por causa da jogada (e a mesa fica sabendo). */
export function drawFor(
  res: Resolution,
  playerId: PlayerId,
  count: number,
  ctx: ActionContext,
): Resolution {
  if (count <= 0) return res;
  const drawn = giveCards(res.state, playerId, count, ctx.random);
  if (drawn.cards.length === 0) return res;
  return addNotes(
    { ...res, state: drawn.state },
    { kind: 'drew', playerId, count: drawn.cards.length },
  );
}

/**
 * Escudo Orbital: se `playerId` tem um, ele bloqueia o ataque e se gasta (a mesa vê). Devolve
 * `null` quando não há escudo (o ataque acontece).
 */
export function blockedByShield(res: Resolution, playerId: PlayerId): Resolution | null {
  const shield = findEffect(res.turn.effects, 'shield', playerId);
  if (!shield) return null;
  return addNotes(
    updateEffects(res, (effects) => effects.filter((effect) => effect !== shield)),
    { kind: 'shielded', playerId },
  );
}
