import { hasEnoughCards, libraryOf, selectDecks, type Deck } from '@cah/engine';

/** Um pacote como aparece na lista de configurações. */
export interface DeckOption {
  readonly id: string;
  readonly name: string;
  readonly blackCount: number;
  readonly whiteCount: number;
  readonly isRecommended: boolean;
  readonly isIncluded: boolean;
  /** Desmarcar deixaria a partida sem cartas suficientes. */
  readonly isLocked: boolean;
}

/** Quantas cartas entram na partida com a seleção atual. */
export interface SelectionTotals {
  readonly blackCount: number;
  readonly whiteCount: number;
}

/** Monta a lista de pacotes para os checkboxes, na ordem recebida. */
export function deckOptions(
  decks: readonly Deck[],
  excludedDeckIds: readonly string[],
  recommendedDeckId: string,
): readonly DeckOption[] {
  return decks.map((deck) => {
    const isIncluded = !excludedDeckIds.includes(deck.id);
    return {
      id: deck.id,
      name: deck.name,
      blackCount: deck.black.length,
      whiteCount: deck.white.length,
      isRecommended: deck.id === recommendedDeckId,
      isIncluded,
      isLocked: isIncluded && !canExclude(decks, excludedDeckIds, deck.id),
    };
  });
}

/** Liga ou desliga um pacote, devolvendo a nova lista de desativados. */
export function toggleDeck(
  excludedDeckIds: readonly string[],
  deckId: string,
  shouldInclude: boolean,
): readonly string[] {
  const others = excludedDeckIds.filter((id) => id !== deckId);
  return shouldInclude ? others : [...others, deckId];
}

/** Desativados para jogar só com um pacote (o recomendado, por exemplo). */
export function onlyDeck(decks: readonly Deck[], deckId: string): readonly string[] {
  return decks.filter((deck) => deck.id !== deckId).map((deck) => deck.id);
}

export function selectionTotals(
  decks: readonly Deck[],
  excludedDeckIds: readonly string[],
): SelectionTotals {
  const library = libraryOf(selectDecks(decks, excludedDeckIds));
  return { blackCount: library.black.length, whiteCount: library.white.length };
}

function canExclude(
  decks: readonly Deck[],
  excludedDeckIds: readonly string[],
  deckId: string,
): boolean {
  const excluded = toggleDeck(excludedDeckIds, deckId, false);
  return hasEnoughCards(libraryOf(selectDecks(decks, excluded)));
}
