import { isWild, type UnoCard, type UnoCardId, type UnoCardKind, type UnoColor } from '../cards';
import { canFollowInPlay } from '../playable';
import type { UnoError } from '../result';
import type { UnoHouseRules } from '../settings';
import { isChallengeableDraw, isLegalDrawFour } from './challenge';
import { playEffectKinds } from './echo';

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
 * Efeitos que podem ir numa jogada com várias cartas (Espelho e Sequência): os do baralho base e
 * os de compra. Efeitos com alvo ou que ficam na mesa não entram (seção 2.7.5).
 */
const CHAIN_SAFE_KINDS: ReadonlySet<UnoCardKind> = new Set([
  'number',
  'skip',
  'reverse',
  'drawTwo',
  'wildDrawFour',
  'drawSix',
  'drawTen',
]);

/**
 * As cartas podem ir juntas na mesma jogada? Uma carta sozinha sempre pode; várias, só se nenhum
 * efeito (contando o que cada Eco repete, a partir de `topEffect`) tiver alvo ou ficar na mesa.
 */
export function canPlayTogether(cards: readonly UnoCard[], topEffect: UnoCardKind | null): boolean {
  if (cards.length < 2) return true;
  return playEffectKinds(cards, topEffect).every(
    (kind) => kind === null || CHAIN_SAFE_KINDS.has(kind),
  );
}

/**
 * Desafio do +4 (RUC-5) numa jogada com várias cartas: cada +4 (ou +10) confere a cor que valia
 * logo antes dele, com as cartas que ainda estavam na mão. Um +4 no meio da jogada não escolhe
 * cor, então o +4 seguinte não tem cor a conferir.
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
    if (isChallengeableDraw(card) && current !== null && !isLegalDrawFour(hand, current)) {
      return false;
    }
    current = isWild(card) ? null : card.color;
  }
  return true;
}
