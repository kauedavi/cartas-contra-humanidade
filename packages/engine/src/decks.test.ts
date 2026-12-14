import { describe, expect, it } from 'vitest';
import type { Deck } from './cards';
import { MIN_WHITE_CARDS, areKnownDecks, hasEnoughCards, libraryOf, selectDecks } from './decks';
import { applyAction } from './game';
import { DEFAULT_SETTINGS } from './settings';
import { createGame } from './state';
import { TEST_DECK, act, blackCard, ctx, expectError, lobbyWith } from './testing/fixtures';

/** Pacote pequeno: sozinho não basta para uma partida. */
const SMALL_DECK: Deck = {
  id: 'pequeno',
  name: 'Pequeno',
  language: 'pt-BR',
  black: [{ ...blackCard(1), id: 'pequeno-b1' }],
  white: [{ id: 'pequeno-w1', text: 'Resposta extra' }],
};

const ONLY_WHITE_DECK: Deck = { ...SMALL_DECK, id: 'so-brancas', black: [] };

describe('seleção de pacotes', () => {
  it('usa todos os pacotes, menos os desativados', () => {
    const decks = [TEST_DECK, SMALL_DECK, ONLY_WHITE_DECK];
    expect(selectDecks(decks, ['pequeno']).map((deck) => deck.id)).toEqual(['test', 'so-brancas']);
    expect(selectDecks(decks, [])).toEqual(decks);
  });

  it('junta as cartas dos pacotes', () => {
    const library = libraryOf([TEST_DECK, SMALL_DECK]);
    expect(library.black).toHaveLength(TEST_DECK.black.length + 1);
    expect(library.white).toHaveLength(TEST_DECK.white.length + 1);
  });

  it(`exige ao menos 1 carta preta e ${MIN_WHITE_CARDS} brancas`, () => {
    expect(hasEnoughCards(libraryOf([TEST_DECK]))).toBe(true);
    expect(hasEnoughCards(libraryOf([SMALL_DECK]))).toBe(false);
    expect(hasEnoughCards({ black: [], white: TEST_DECK.white })).toBe(false);
  });

  it('reconhece só pacotes existentes e sem repetição', () => {
    expect(areKnownDecks([TEST_DECK, SMALL_DECK], ['pequeno'])).toBe(true);
    expect(areKnownDecks([TEST_DECK], ['inventado'])).toBe(false);
    expect(areKnownDecks([TEST_DECK, SMALL_DECK], ['pequeno', 'pequeno'])).toBe(false);
  });
});

describe('pacotes na partida', () => {
  const lobby = (excludedDeckIds: readonly string[]) => {
    const initial = createGame([TEST_DECK, SMALL_DECK], { ...DEFAULT_SETTINGS, excludedDeckIds });
    return ['a', 'b', 'c'].reduce(
      (state, id) => act(state, { type: 'addPlayer', playerId: id, name: id }),
      initial,
    );
  };

  it('monta os montes só com os pacotes ativos', () => {
    const state = act(lobby(['pequeno']), { type: 'startGame' });
    const cardIds = [
      ...state.white.drawPile,
      ...state.black.drawPile,
      ...state.players.flatMap((p) => p.hand),
    ].map((card) => card.id);
    expect(cardIds.some((id) => id.startsWith('pequeno'))).toBe(false);
  });

  it('inclui todos os pacotes por padrão', () => {
    const state = act(lobby([]), { type: 'startGame' });
    const total = state.white.drawPile.length + state.players.flatMap((p) => p.hand).length;
    expect(total).toBe(TEST_DECK.white.length + SMALL_DECK.white.length);
  });

  it('recusa desativar pacotes demais (cartas insuficientes)', () => {
    const settings = { ...DEFAULT_SETTINGS, excludedDeckIds: ['test'] };
    expect(applyAction(lobby([]), { type: 'updateSettings', settings }, ctx())).toEqual({
      ok: false,
      error: 'not-enough-cards',
    });
  });

  it('recusa pacote desconhecido', () => {
    const settings = { ...DEFAULT_SETTINGS, excludedDeckIds: ['inventado'] };
    expectError(lobbyWith(3), { type: 'updateSettings', settings }, 'invalid-settings');
  });

  it('não começa se os pacotes ativos não bastam', () => {
    expectError(lobby(['test']), { type: 'startGame' }, 'not-enough-cards');
  });
});
