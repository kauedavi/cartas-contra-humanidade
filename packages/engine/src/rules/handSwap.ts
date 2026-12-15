import type { CardId } from '../cards';
import { findPlayer, type PlayerId, type PlayerStatus } from '../players';
import { fail, type ActionResult, type GameError } from '../result';
import { HAND_SWAP_MAX_CARDS, type GameSettings, type HandSwapRule } from '../settings';
import type { ActionContext, GameState, PhaseKind } from '../state';
import { exchangeCards } from './hands';

/** O que é preciso saber para decidir se um jogador pode trocar cartas agora. */
export interface HandSwapCheck {
  readonly settings: GameSettings;
  readonly phase: PhaseKind;
  readonly roundNumber: number;
  readonly player: { readonly status: PlayerStatus; readonly lastHandSwapRound: number | null };
}

/**
 * Por que o jogador **não** pode trocar cartas agora (`null` = pode).
 * Exportada para a interface mostrar o botão com a mesma regra que o motor aplica.
 */
export function handSwapRefusal({
  settings,
  phase,
  roundNumber,
  player,
}: HandSwapCheck): GameError | null {
  const rule = settings.houseRules.handSwap;
  if (!rule.enabled) return 'rule-disabled';
  if (phase !== 'playing' && phase !== 'judging' && phase !== 'roundOver') return 'wrong-phase';
  if (player.status !== 'active') return 'not-a-participant';
  const next = nextHandSwapRound(player.lastHandSwapRound, rule);
  if (next !== null && roundNumber < next) return 'swap-on-cooldown';
  return null;
}

/** Primeira rodada em que o jogador pode trocar de novo (`null` = ainda não trocou). */
export function nextHandSwapRound(lastRound: number | null, rule: HandSwapRule): number | null {
  return lastRound === null ? null : lastRound + rule.everyRounds;
}

/**
 * "Trocar cartas": o jogador troca até HAND_SWAP_MAX_CARDS cartas da mão por outras do monte,
 * de graça, uma vez a cada intervalo de rodadas escolhido no lobby.
 */
export function swapHand(
  state: GameState,
  playerId: PlayerId,
  cardIds: readonly CardId[],
  ctx: ActionContext,
): ActionResult {
  const player = findPlayer(state.players, playerId);
  if (!player) return fail('player-not-found');
  const refusal = handSwapRefusal({
    settings: state.settings,
    phase: state.phase.kind,
    roundNumber: state.roundNumber,
    player,
  });
  if (refusal) return fail(refusal);
  if (cardIds.length > HAND_SWAP_MAX_CARDS) return fail('wrong-card-count');

  return exchangeCards(state, playerId, cardIds, ctx.random, (p) => ({
    ...p,
    lastHandSwapRound: state.roundNumber,
  }));
}
