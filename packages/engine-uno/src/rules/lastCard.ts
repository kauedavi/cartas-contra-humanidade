import { hasAnyPack } from '../packs';
import { findPlayer, isInHand, updatePlayer, type PlayerId } from '../players';
import { fail, ok, type UnoActionResult } from '../result';
import { LAST_CARD_PENALTY } from '../settings';
import type { ActionContext, UnoGameState } from '../state';
import { giveCards } from './deck';

/** Cartas na mão que permitem avisar "SUN!" na própria vez (antes de jogar a penúltima). */
const CALL_ON_TURN_HAND_SIZE = 2;

/**
 * Grita "SUN!" (RU-08): com 2 cartas na própria vez (vai jogar a penúltima) ou com 1 carta
 * a qualquer momento (inclusive para se salvar antes que alguém aperte "Pegou!"). Com o
 * Espelho ou a Sequência (RUC-6, RUC-7), ou com pacotes (a Erupção Solar e o Presente de Grego
 * tiram várias cartas de uma vez), na própria vez vale gritar com mais de 2, mas o grito só
 * fica se a jogada deixar 1 carta (ver `playCard`).
 */
export function callLastCard(state: UnoGameState, playerId: PlayerId): UnoActionResult {
  const { phase } = state;
  if (phase.kind !== 'turn') return fail('wrong-phase');
  const player = findPlayer(state.players, playerId);
  if (!player || !isInHand(player)) return fail('player-not-found');

  const handSize = player.hand.length;
  const isOwnTurn = phase.currentId === playerId;
  if (handSize !== 1 && !(isOwnTurn && canCallOnTurn(state, handSize))) {
    return fail('cannot-call-yet');
  }

  return ok({
    ...state,
    players: updatePlayer(state.players, playerId, (p) => ({ ...p, calledLastCard: true })),
    phase: {
      ...phase,
      lastCardRisk: phase.lastCardRisk === playerId ? null : phase.lastCardRisk,
    },
  });
}

function canCallOnTurn(state: UnoGameState, handSize: number): boolean {
  if (handSize === CALL_ON_TURN_HAND_SIZE) return true;
  const { mirror, drawSequence } = state.settings.houseRules;
  const canDropMany = mirror || drawSequence || hasAnyPack(state.settings.packs);
  return canDropMany && handSize > CALL_ON_TURN_HAND_SIZE;
}

/**
 * "Pegou!" (RU-08): enquanto a janela estiver aberta, qualquer outro jogador pode apontar
 * quem ficou com 1 carta sem avisar. O esquecido compra 2. Vale o primeiro a chegar.
 */
export function catchLastCard(
  state: UnoGameState,
  playerId: PlayerId,
  targetId: PlayerId,
  ctx: ActionContext,
): UnoActionResult {
  const { phase } = state;
  if (phase.kind !== 'turn') return fail('wrong-phase');
  if (!findPlayer(state.players, playerId)) return fail('player-not-found');
  const isCatchable =
    phase.lastCardRisk === targetId &&
    targetId !== playerId &&
    findPlayer(state.players, targetId) !== undefined;
  if (!isCatchable) return fail('nothing-to-catch');

  const drawn = giveCards(state, targetId, LAST_CARD_PENALTY, ctx.random);
  return ok({ ...drawn.state, phase: { ...phase, lastCardRisk: null } });
}
