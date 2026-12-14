import { MAX_PICK, type BlackCard, type Deck, type WhiteCard } from './cards';
import { HAND_SIZE, MAX_PLAYERS } from './settings';

/** Mínimo de cartas pretas nos pacotes escolhidos: sem elas não há rodada. */
export const MIN_BLACK_CARDS = 1;

/**
 * Mínimo de cartas brancas nos pacotes escolhidos. Com a sala cheia, todas as mãos
 * mais as respostas de uma rodada precisam existir ao mesmo tempo (o descarte é
 * reembaralhado depois, então isso basta para a partida não travar).
 */
export const MIN_WHITE_CARDS = MAX_PLAYERS * (HAND_SIZE + MAX_PICK);

/** Cartas reunidas de um ou mais pacotes. */
export interface CardLibrary {
  readonly black: readonly BlackCard[];
  readonly white: readonly WhiteCard[];
}

/** Os pacotes que entram na partida: todos, menos os desativados pelo anfitrião. */
export function selectDecks(
  decks: readonly Deck[],
  excludedDeckIds: readonly string[],
): readonly Deck[] {
  const excluded = new Set(excludedDeckIds);
  return decks.filter((deck) => !excluded.has(deck.id));
}

/** Junta as cartas de vários pacotes. */
export function libraryOf(decks: readonly Deck[]): CardLibrary {
  return {
    black: decks.flatMap((deck) => deck.black),
    white: decks.flatMap((deck) => deck.white),
  };
}

/** Se as cartas bastam para uma partida com a sala cheia. */
export function hasEnoughCards(library: CardLibrary): boolean {
  return library.black.length >= MIN_BLACK_CARDS && library.white.length >= MIN_WHITE_CARDS;
}

/** Se todos os pacotes desativados existem (e nenhum aparece repetido). */
export function areKnownDecks(decks: readonly Deck[], deckIds: readonly string[]): boolean {
  const known = new Set(decks.map((deck) => deck.id));
  return new Set(deckIds).size === deckIds.length && deckIds.every((id) => known.has(id));
}
