import { isWild, type UnoCard, type UnoCardId, type UnoColor } from '../cards';
import { canFollowInPlay } from '../playable';
import type { UnoError } from '../result';
import type { UnoHouseRules } from '../settings';
import { isLegalDrawFour } from './challenge';

/**
 * Espelho (RUC-6) e Sequência (RUC-7): as cartas de uma jogada, na ordem em que vão para o
 * descarte. A primeira (`lead`) é a que precisa combinar com o topo; cada uma das seguintes
 * (`chainIds`) precisa poder vir logo depois da anterior.
 */
export function resolvePlayedCards(
  rules: UnoHouseRules,
  hand: readonly UnoCard[],
  lead: UnoCard,
  chainIds: readonly UnoCardId[],
): readonly UnoCard[] | UnoError {
  const ids = new Set([lead.id, ...chainIds]);
  if (ids.size !== chainIds.length + 1) return 'card-not-in-hand';

  const cards: UnoCard[] = [lead];
  for (const id of chainIds) {
    const card = hand.find((c) => c.id === id);
    if (!card) return 'card-not-in-hand';
    const previous = cards.at(-1) ?? lead;
    if (!canFollowInPlay(card, previous, rules)) return 'chain-not-allowed';
    cards.push(card);
  }
  return cards;
}

/**
 * Desafio do +4 (RUC-5) numa jogada com várias cartas: cada +4 confere a cor que valia logo
 * antes dele, com as cartas que ainda estavam na mão. Um +4 no meio da jogada não escolhe cor,
 * então o +4 seguinte não tem cor a conferir.
 */
export function isLegalDrawFourPlay(
  handBefore: readonly UnoCard[],
  cards: readonly UnoCard[],
  color: UnoColor,
): boolean {
  let hand = handBefore;
  let current: UnoColor | null = color;
  for (const card of cards) {
    hand = hand.filter((c) => c.id !== card.id);
    if (card.kind === 'wildDrawFour' && current !== null && !isLegalDrawFour(hand, current)) {
      return false;
    }
    current = isWild(card) ? null : card.color;
  }
  return true;
}
