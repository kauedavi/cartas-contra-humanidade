import type { UnoCard, UnoCardKind } from '../cards';
import { isInHand, type PlayerId, type UnoPlayer } from '../players';
import type { UnoError } from '../result';
import type { UnoHouseRules } from '../settings';
import type { UnoGameState } from '../state';
import { exchangeCardOf, needsSwapTarget } from './sevenZero';

/** Efeitos de pacote com alvo (seção 2.7): pedem outro jogador da mão na hora de jogar. */
const TARGETED_KINDS: ReadonlySet<UnoCardKind> = new Set([
  'heist',
  'gift',
  'telescope',
  'crosshair',
  'freeze',
  'duel',
  'openHand',
  'satellite',
  'comet',
]);

/** O efeito pede um alvo? */
export function isTargetedKind(kind: UnoCardKind | null): boolean {
  return kind !== null && TARGETED_KINDS.has(kind);
}

/**
 * Que alvo a jogada pede:
 * - `swap`: a troca de mãos (7 com a regra 7 e 0, Troca de Deck); vale quem caiu;
 * - `pack`: uma carta de pacote com alvo; só vale quem está conectado (2.7.1);
 * - `none`: nenhum (mandar um alvo é recusado).
 */
export type TargetNeed = 'none' | 'swap' | 'pack';

export function targetNeedOf(
  rules: UnoHouseRules,
  cards: readonly UnoCard[],
  effectKinds: readonly (UnoCardKind | null)[],
): TargetNeed {
  if (effectKinds.some(isTargetedKind)) return 'pack';
  const exchange = exchangeCardOf(rules, cards);
  return exchange !== null && needsSwapTarget(rules, exchange) ? 'swap' : 'none';
}

/** O que a regra do alvo olha em cada jogador (o do estado ou o da visão). */
export type TargetCandidate = Pick<UnoPlayer, 'id' | 'status' | 'connected'>;

/** Quem pode ser escolhido como alvo de `playerId` (a interface e os bots usam a mesma regra). */
export function canBeTarget(
  players: readonly TargetCandidate[],
  need: TargetNeed,
  playerId: PlayerId,
  targetId: PlayerId,
): boolean {
  const target = players.find((player) => player.id === targetId);
  if (!target || targetId === playerId || !isInHand(target)) return false;
  return need !== 'pack' || target.connected;
}

/** Confere o alvo: obrigatório quando a jogada pede um e proibido nas outras. */
export function resolveTarget(
  state: UnoGameState,
  need: TargetNeed,
  playerId: PlayerId,
  targetId: PlayerId | undefined,
): { readonly targetId: PlayerId | null } | { readonly error: UnoError } {
  if (need === 'none') {
    return targetId === undefined ? { targetId: null } : { error: 'target-not-allowed' };
  }
  if (targetId === undefined) return { error: 'target-required' };
  if (!canBeTarget(state.players, need, playerId, targetId)) return { error: 'invalid-target' };
  return { targetId };
}
