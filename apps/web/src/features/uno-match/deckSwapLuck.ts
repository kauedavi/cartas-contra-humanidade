import { exchangeCardOf, type UnoCard } from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { topCardOf } from './table/unoTableLayout';

/**
 * A Troca de Deck é a carta especial do SUN (duas no baralho). Quem a tira do monte ganha
 * uma aparição do fantasma, só na própria tela: a conta usa apenas a mão do jogador local.
 */

/** A carta é a Troca de Deck (ganha a aura na mão)? */
export function isDeckSwap(card: UnoCard): boolean {
  return card.kind === 'deckSwap';
}

/**
 * O jogador local acabou de tirar uma Troca de Deck do monte (comprando ou na distribuição da
 * mão)? Recebê-la numa troca de mãos não conta: ela não veio do monte. `previous` é `null`
 * quando a partida acabou de aparecer (ex.: depois de um F5), e aí também não conta.
 */
export function gotDeckSwapFromPile(previous: UnoView | null, next: UnoView): boolean {
  if (!previous || next.phase.kind !== 'turn') return false;
  const swaps = next.hand.filter(isDeckSwap);
  if (swaps.length === 0) return false;
  if (previous.handNumber !== next.handNumber) return true;
  const before = new Set(previous.hand.map((card) => card.id));
  if (swaps.every((card) => before.has(card.id))) return false;
  return !cameFromExchange(previous, next);
}

/**
 * A mão mudou por uma troca: a jogada nova tem uma carta que troca de mãos (7 ou 0 com a regra
 * 7 e 0, ou a Troca de Deck), mesmo no meio de uma jogada com várias cartas.
 */
function cameFromExchange(previous: UnoView, next: UnoView): boolean {
  const top = topCardOf(next);
  if (!top || top.id === topCardOf(previous)?.id) return false;
  const lastPlay = next.phase.kind === 'turn' ? next.phase.lastPlay : null;
  return exchangeCardOf(next.settings.houseRules, lastPlay?.cards ?? [top]) !== null;
}
