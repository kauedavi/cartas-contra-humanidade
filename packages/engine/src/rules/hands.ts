import { drawCards } from '../pile';
import type { Player } from '../players';
import type { RandomSource } from '../random';
import { HAND_SIZE } from '../settings';
import type { GameState } from '../state';

/**
 * Completa a mão dos jogadores ativos até HAND_SIZE cartas (RJ-07).
 * Quem está desconectado só recebe ao voltar (na próxima compra): assim, depois de uma
 * migração de anfitrião, as cartas da mão dele ficam no monte até ele informar quais eram.
 */
export function refillHands(state: GameState, random: RandomSource): GameState {
  let white = state.white;
  const players = state.players.map((player): Player => {
    if (player.status !== 'active' || !player.connected) return player;
    const draw = drawCards(white, HAND_SIZE - player.hand.length, random);
    white = draw.pile;
    return draw.cards.length > 0 ? { ...player, hand: [...player.hand, ...draw.cards] } : player;
  });
  return { ...state, players, white };
}
