import type { CardId, WhiteCard } from '../cards';
import { findPlayer, updatePlayer, type PlayerId } from '../players';
import { shuffle, type RandomSource } from '@cah/game-kit';
import { fail, ok, type ActionResult } from '../result';
import type { ActionContext, GameState } from '../state';
import { advanceIfEveryoneSubmitted } from './round';

/** Um jogador joga suas cartas brancas, na ordem em que devem ser lidas (RJ-03). */
export function playCards(
  state: GameState,
  playerId: PlayerId,
  cardIds: readonly CardId[],
  ctx: ActionContext,
): ActionResult {
  const { phase } = state;
  if (phase.kind !== 'playing') return fail('wrong-phase');

  const { round } = phase;
  if (round.czarId === playerId) return fail('czar-cannot-play');
  if (!round.participants.includes(playerId)) return fail('not-a-participant');
  if (round.submissions.some((s) => s.playerId === playerId)) return fail('already-submitted');
  if (cardIds.length !== round.blackCard.pick) return fail('wrong-card-count');
  if (new Set(cardIds).size !== cardIds.length) return fail('duplicate-card');

  const player = findPlayer(state.players, playerId);
  if (!player) return fail('player-not-found');

  const cards = cardIds
    .map((id) => player.hand.find((card) => card.id === id))
    .filter((card): card is WhiteCard => card !== undefined);
  if (cards.length !== cardIds.length) return fail('card-not-in-hand');

  return ok(advanceIfEveryoneSubmitted(submit(state, playerId, cards), ctx));
}

/** Prazo esgotado: joga cartas aleatórias por quem ainda não jogou (RJ-04). */
export function autoPlayPending(state: GameState, random: RandomSource): GameState {
  const { phase } = state;
  if (phase.kind !== 'playing') return state;

  const submitted = new Set(phase.round.submissions.map((s) => s.playerId));
  const pick = phase.round.blackCard.pick;

  return phase.round.participants.reduce((current, playerId) => {
    const player = findPlayer(current.players, playerId);
    if (!player?.connected || submitted.has(playerId) || player.hand.length === 0) return current;
    return submit(current, playerId, shuffle(player.hand, random).slice(0, pick));
  }, state);
}

/** Tira as cartas da mão do jogador e registra a resposta na rodada. */
function submit(state: GameState, playerId: PlayerId, cards: readonly WhiteCard[]): GameState {
  const { phase } = state;
  if (phase.kind !== 'playing') return state;

  const playedIds = new Set(cards.map((card) => card.id));
  return {
    ...state,
    players: updatePlayer(state.players, playerId, (player) => ({
      ...player,
      hand: player.hand.filter((card) => !playedIds.has(card.id)),
    })),
    phase: {
      ...phase,
      round: { ...phase.round, submissions: [...phase.round.submissions, { playerId, cards }] },
    },
  };
}
