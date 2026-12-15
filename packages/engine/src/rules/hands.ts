import { discardCards, drawCards, type RandomSource } from '@cah/game-kit';
import type { CardId } from '../cards';
import { findPlayer, updatePlayer, type Player, type PlayerId } from '../players';
import { fail, ok, type ActionResult } from '../result';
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

/**
 * Troca cartas da mão por outras do monte (usada por "Reiniciar o Universo" e "Trocar cartas").
 * Confere se as cartas são da mão e não se repetem; `update` aplica o custo de cada regra.
 */
export function exchangeCards(
  state: GameState,
  playerId: PlayerId,
  cardIds: readonly CardId[],
  random: RandomSource,
  update: (player: Player) => Player,
): ActionResult {
  const player = findPlayer(state.players, playerId);
  if (!player) return fail('player-not-found');
  if (cardIds.length === 0) return fail('wrong-card-count');
  if (new Set(cardIds).size !== cardIds.length) return fail('duplicate-card');

  const swapped = new Set(cardIds);
  const discarded = player.hand.filter((card) => swapped.has(card.id));
  if (discarded.length !== cardIds.length) return fail('card-not-in-hand');

  // Descarta antes de comprar: se o monte acabar, as trocadas podem voltar embaralhadas.
  const draw = drawCards(discardCards(state.white, discarded), discarded.length, random);
  return ok({
    ...state,
    white: draw.pile,
    players: updatePlayer(state.players, playerId, (p) =>
      update({ ...p, hand: [...p.hand.filter((card) => !swapped.has(card.id)), ...draw.cards] }),
    ),
  });
}
