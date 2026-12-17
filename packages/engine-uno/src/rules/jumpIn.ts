import type { UnoCard } from '../cards';
import { findEffect } from '../effects';
import { isIdenticalCard } from '../playable';
import { findPlayer, isInTurnOrder, type PlayerId } from '../players';
import type { UnoError } from '../result';
import { topCard, type UnoGameState, type UnoTurn } from '../state';

/**
 * De quem é a jogada de `playerId`: a vez atual, se for dele; ou, com o Corte (RUC-3), a vez
 * que ele "rouba" ao jogar uma carta idêntica à do topo. A partir dele a vez segue normalmente
 * (quem estava entre o jogador anterior e ele é pulado). Quem está congelado ou na Mira
 * (pacotes) não corta: as vezes perdidas não se recuperam fora da vez.
 */
export function turnForPlay(
  state: UnoGameState,
  turn: UnoTurn,
  playerId: PlayerId,
  card: UnoCard | undefined,
): UnoTurn | UnoError {
  if (turn.currentId === playerId) return turn;
  if (!state.settings.houseRules.jumpIn) return 'not-your-turn';
  if (!card) return 'card-not-in-hand';

  const player = findPlayer(state.players, playerId);
  if (!player || !isInTurnOrder(player) || !isIdenticalCard(card, topCard(state))) {
    return 'not-your-turn';
  }
  const isLosingTurns =
    findEffect(turn.effects, 'frozen', playerId) !== undefined ||
    findEffect(turn.effects, 'marked', playerId) !== undefined;
  if (isLosingTurns) return 'not-your-turn';
  return { ...turn, currentId: playerId, drawnCardId: null, drawFourChallenge: null };
}
