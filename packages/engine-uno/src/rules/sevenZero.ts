import { ROTATE_HANDS_VALUE, SWAP_HANDS_VALUE, type UnoCard } from '../cards';
import { findPlayer, isInHand, type PlayerId, type UnoPlayer } from '../players';
import type { UnoError } from '../result';
import type { UnoHouseRules } from '../settings';
import type { UnoDirection, UnoGameState } from '../state';

/**
 * A carta pede um alvo para trocar de mão? A Troca de Deck sempre pede; o 7, só com a regra
 * 7 e 0 ligada (RUC-4). A interface usa a mesma função para abrir a escolha do alvo.
 */
export function needsSwapTarget(rules: UnoHouseRules, card: UnoCard): boolean {
  if (card.kind === 'deckSwap') return true;
  return rules.sevenZero && card.kind === 'number' && card.value === SWAP_HANDS_VALUE;
}

/** O 0 passa todas as mãos adiante (só com a regra 7 e 0, RUC-4)? */
function isRotationCard(rules: UnoHouseRules, card: UnoCard): boolean {
  return rules.sevenZero && card.kind === 'number' && card.value === ROTATE_HANDS_VALUE;
}

/**
 * A carta da jogada que troca de mãos: a Troca de Deck, ou o 7 ou o 0 com a regra 7 e 0
 * (RUC-4); `null` se nenhuma troca. Numa jogada com várias cartas (Espelho), só uma troca
 * acontece: a da última carta que troca.
 */
export function exchangeCardOf(rules: UnoHouseRules, cards: readonly UnoCard[]): UnoCard | null {
  return (
    cards.findLast((card) => needsSwapTarget(rules, card) || isRotationCard(rules, card)) ?? null
  );
}

/**
 * Confere o alvo da troca: obrigatório quando a carta que troca (`exchangeCardOf`) é a Troca
 * de Deck ou o 7 (com a regra ligada) e proibido nas outras jogadas.
 * O alvo precisa estar na mão atual e não pode ser quem jogou.
 */
export function resolveSwapTarget(
  state: UnoGameState,
  card: UnoCard | null,
  playerId: PlayerId,
  targetId: PlayerId | undefined,
): { readonly targetId: PlayerId | null } | { readonly error: UnoError } {
  if (!card || !needsSwapTarget(state.settings.houseRules, card)) {
    return targetId === undefined ? { targetId: null } : { error: 'target-not-allowed' };
  }
  if (targetId === undefined) return { error: 'target-required' };
  const target = findPlayer(state.players, targetId);
  if (!target || targetId === playerId || !isInHand(target)) return { error: 'invalid-target' };
  return { targetId };
}

/**
 * Efeito da Troca de Deck e do 7 e do 0 (RUC-4) depois do descarte. `card` é a carta que troca
 * (`exchangeCardOf`) e `direction`, o sentido que vale depois da jogada. Quem recebe uma mão
 * nova perde o aviso de "SUN!" que tinha dado (ele avisa de novo, se ficou com 1 carta).
 */
export function applyHandExchange(
  state: UnoGameState,
  card: UnoCard | null,
  playerId: PlayerId,
  targetId: PlayerId | null,
  direction: UnoDirection,
): UnoGameState {
  if (targetId !== null) return swapHands(state, playerId, targetId);
  const isRotation = card !== null && isRotationCard(state.settings.houseRules, card);
  return isRotation ? rotateHands(state, direction) : state;
}

function swapHands(state: UnoGameState, aId: PlayerId, bId: PlayerId): UnoGameState {
  const a = findPlayer(state.players, aId);
  const b = findPlayer(state.players, bId);
  if (!a || !b) return state;
  const handOf = new Map([
    [aId, b.hand],
    [bId, a.hand],
  ]);
  return { ...state, players: state.players.map((p) => withHand(p, handOf.get(p.id))) };
}

/** Cada jogador da mão (mesmo quem caiu) passa a mão para o próximo no sentido do jogo. */
function rotateHands(state: UnoGameState, direction: UnoDirection): UnoGameState {
  const seated = state.players.filter(isInHand);
  const handOf = new Map(
    seated.map((player, i) => {
      const giver = seated[(i - direction + seated.length) % seated.length];
      return [player.id, giver?.hand ?? player.hand] as const;
    }),
  );
  return { ...state, players: state.players.map((p) => withHand(p, handOf.get(p.id))) };
}

function withHand(player: UnoPlayer, hand: readonly UnoCard[] | undefined): UnoPlayer {
  return hand === undefined ? player : { ...player, hand, calledLastCard: false };
}
