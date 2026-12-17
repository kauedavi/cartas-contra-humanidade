import type { Deck } from '@cah/engine';
import { NO_PACKS, createUnoDeck, isSameFace, type UnoCard, type UnoPacks } from '@cah/engine-uno';
import type { GameView } from '@cah/protocol';

/** Cor da carta do CAH: brancas são respostas (vão para a mão), pretas são perguntas. */
export type CahCardColor = 'white' | 'black';

/** Uma carta do CAH na lista do admin. */
export interface CatalogCard {
  readonly id: string;
  readonly text: string;
  readonly color: CahCardColor;
  readonly deckName: string;
  /** Quantas respostas a carta preta pede (nas brancas, 0). */
  readonly pick: number;
  /** Texto sem acentos e em minúsculas, para a busca. */
  readonly searchText: string;
}

/** Tira acentos e maiúsculas: "Coração" e "coracao" viram a mesma coisa na busca. */
export function normalizeSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/** Todas as cartas de todos os pacotes (inclusive os desligados no lobby), brancas e pretas. */
export function buildCahCatalog(decks: readonly Deck[]): readonly CatalogCard[] {
  return decks.flatMap((deck) => [
    ...deck.white.map((card) => entry(card.id, card.text, 'white', deck.name, 0)),
    ...deck.black.map((card) => entry(card.id, card.text, 'black', deck.name, card.pick)),
  ]);
}

function entry(
  id: string,
  text: string,
  color: CahCardColor,
  deckName: string,
  pick: number,
): CatalogCard {
  return { id, text, color, deckName, pick, searchText: normalizeSearch(`${text} ${deckName}`) };
}

/** Resultado da busca: as primeiras cartas encontradas e quantas existem ao todo. */
export interface CardSearchResult {
  readonly cards: readonly CatalogCard[];
  readonly total: number;
}

/**
 * Cartas da cor pedida que têm todas as palavras digitadas (em qualquer ordem). Só as
 * primeiras `limit` voltam: a lista inteira tem milhares e travaria a tela.
 */
export function searchCards(
  catalog: readonly CatalogCard[],
  query: string,
  color: CahCardColor,
  limit: number,
): CardSearchResult {
  const words = normalizeSearch(query).split(/\s+/).filter(Boolean);
  const found = catalog.filter(
    (card) => card.color === color && words.every((word) => card.searchText.includes(word)),
  );
  return { cards: found.slice(0, limit), total: found.length };
}

/**
 * Uma carta de cada face do SUN, na ordem do baralho: cor por cor, os coringas e depois as
 * cartas dos pacotes ligados na sala (55 faces no baralho base; só dá para dar cartas que
 * existem no baralho da partida).
 */
export function sunFaces(packs: UnoPacks = NO_PACKS): readonly UnoCard[] {
  return createUnoDeck(packs).reduce<UnoCard[]>(
    (faces, card) => (faces.some((face) => isSameFace(face, card)) ? faces : [...faces, card]),
    [],
  );
}

/**
 * Dá para dar cartas agora? No CAH, com a partida começada (as mãos existem); no SUN, durante
 * uma mão (entre as mãos não há cartas na mesa).
 */
export function canGrantCards(view: GameView): boolean {
  const { kind } = view.phase;
  return view.game === 'cah' ? kind !== 'lobby' : kind === 'turn';
}

/** Para quem dá para dar cartas: no SUN, só quem está na mão atual. */
export function grantRecipients(view: GameView): readonly { id: string; name: string }[] {
  return view.game === 'uno' ? view.players.filter((p) => p.status === 'active') : view.players;
}
