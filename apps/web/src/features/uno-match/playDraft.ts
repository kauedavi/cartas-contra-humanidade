import { canFollowInPlay, drawAmount, type UnoCard } from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { turnOf } from './unoMatchView';

/**
 * Jogada com várias cartas (Espelho e Sequência, RUC-6 e RUC-7) sendo montada na mão: a
 * primeira carta combina com o topo e cada uma das seguintes pode vir logo depois da anterior.
 * A regra é a mesma do motor (`canFollowInPlay`); o anfitrião confere tudo de novo.
 */

/**
 * As cartas da jogada em montagem, se ela ainda vale (a vez pode ter passado, por exemplo);
 * senão, `null`.
 */
export function draftCards(
  view: UnoView,
  ids: readonly string[],
  playableIds: ReadonlySet<string>,
): readonly UnoCard[] | null {
  const cards = ids.flatMap((id) => view.hand.filter((card) => card.id === id));
  const [lead] = cards;
  if (!lead || cards.length !== ids.length || !playableIds.has(lead.id)) return null;
  const rules = view.settings.houseRules;
  const isChain = cards.every(
    (card, index) => index === 0 || canFollowInPlay(card, cards[index - 1] ?? lead, rules),
  );
  return isChain ? cards : null;
}

/** Cartas da mão que podem entrar logo depois da última carta da jogada. */
export function followerIds(view: UnoView, cards: readonly UnoCard[]): ReadonlySet<string> {
  const last = cards.at(-1);
  if (!last) return new Set();
  const used = new Set(cards.map((card) => card.id));
  const rules = view.settings.houseRules;
  return new Set(
    view.hand
      .filter((card) => !used.has(card.id) && canFollowInPlay(card, last, rules))
      .map((card) => card.id),
  );
}

/** Dá para juntar outras cartas a `card`? Depois de comprar, a carta comprada vai sozinha. */
export function canStartChain(view: UnoView, card: UnoCard): boolean {
  if (turnOf(view)?.drawnCardId) return false;
  return followerIds(view, [card]).size > 0;
}

/** Quantas cartas a jogada manda o próximo comprar (+2 e +4 somados). */
export function drawTotalOf(cards: readonly UnoCard[]): number {
  return cards.reduce((sum, card) => sum + drawAmount(card), 0);
}
