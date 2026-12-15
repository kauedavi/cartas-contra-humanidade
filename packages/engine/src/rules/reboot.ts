import type { CardId } from '../cards';
import { findPlayer, type PlayerId } from '../players';
import { fail, type ActionResult } from '../result';
import type { ActionContext, GameState, Round } from '../state';
import { exchangeCards } from './hands';

/** Pontos gastos para trocar cartas em "Reiniciar o Universo". */
export const REBOOT_COST = 1;

/**
 * "Reiniciar o Universo" (RC-02): fora da sua jogada, o jogador gasta 1 ponto
 * para trocar quantas cartas quiser. As trocadas vão para o descarte.
 */
export function rebootHand(
  state: GameState,
  playerId: PlayerId,
  cardIds: readonly CardId[],
  ctx: ActionContext,
): ActionResult {
  if (!state.settings.houseRules.rebootTheUniverse) return fail('rule-disabled');
  const { phase } = state;
  if (phase.kind !== 'playing' && phase.kind !== 'judging' && phase.kind !== 'roundOver') {
    return fail('wrong-phase');
  }

  const player = findPlayer(state.players, playerId);
  if (!player) return fail('player-not-found');
  if (phase.kind === 'playing' && isStillPlaying(phase.round, playerId)) {
    return fail('must-play-first');
  }
  if (player.score < REBOOT_COST) return fail('not-enough-points');

  return exchangeCards(state, playerId, cardIds, ctx.random, (p) => ({
    ...p,
    score: p.score - REBOOT_COST,
  }));
}

/** Ainda precisa jogar cartas nesta rodada? */
function isStillPlaying(round: Round, playerId: PlayerId): boolean {
  return (
    round.participants.includes(playerId) && !round.submissions.some((s) => s.playerId === playerId)
  );
}
