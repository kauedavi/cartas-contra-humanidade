import {
  DEFAULT_UNO_SETTINGS,
  createUnoDeck,
  type UnoCard,
  type UnoHouseRules,
} from '@cah/engine-uno';
import { createSeededRandom } from '@cah/game-kit';
import type { UnoView } from '@cah/protocol';
import { describe, expect, it } from 'vitest';
import { chooseUnoMove, fallbackUnoMove } from './unoBrain';

const DECK = createUnoDeck();
const card = (id: string): UnoCard => {
  const found = DECK.find((c) => c.id === id);
  if (!found) throw new Error(`Carta ${id} não existe`);
  return found;
};

/** Sempre "sim" nos sorteios de hábito (`random() < p`) e escolhe o primeiro item das listas. */
const always = () => 0;
/** Sempre "não" nos sorteios de hábito. */
const never = () => 0.999;

interface TableOptions {
  readonly hand: readonly string[];
  readonly top?: string;
  readonly current?: string;
  readonly otherHands?: readonly number[];
  readonly calledLastCard?: boolean;
  readonly phase?: Partial<Extract<UnoView['phase'], { kind: 'turn' }>>;
  readonly rules?: Partial<UnoHouseRules>;
}

/** A visão do bot `me` numa mesa com mais dois jogadores. */
function table(options: TableOptions): UnoView {
  const top = card(options.top ?? 'pink-5-a');
  const otherHands = options.otherHands ?? [5, 5];
  return {
    game: 'uno',
    playerId: 'me',
    hand: options.hand.map(card),
    players: [
      { id: 'me', handSize: options.hand.length, calledLastCard: options.calledLastCard ?? false },
      ...otherHands.map((handSize, i) => ({ id: `p${i + 1}`, handSize, calledLastCard: false })),
    ].map((p) => ({ ...p, name: p.id, score: 0, status: 'active', connected: true })),
    settings: {
      ...DEFAULT_UNO_SETTINGS,
      houseRules: { ...DEFAULT_UNO_SETTINGS.houseRules, ...options.rules },
    },
    handNumber: 1,
    drawPileSize: 50,
    phase: {
      kind: 'turn',
      currentId: options.current ?? 'me',
      direction: 1,
      color: 'color' in top ? top.color : 'pink',
      topCard: top,
      deadline: null,
      drawPenalty: 0,
      lastCardRisk: null,
      drawFourBy: null,
      drawnCardId: null,
      lastPlay: null,
      ...options.phase,
    },
  };
}

describe('bot do SUN', () => {
  it('joga uma carta válida, nunca uma que não serve', () => {
    const view = table({ hand: ['cyan-3-a', 'pink-9-a', 'yellow-1-a'] });
    expect(chooseUnoMove(view, never)).toMatchObject({ type: 'playCard', cardId: 'pink-9-a' });
  });

  it('guarda o coringa quando tem uma carta colorida que serve', () => {
    const view = table({ hand: ['wild-a', 'cyan-5-a', 'yellow-1-a'] });
    expect(chooseUnoMove(view, always)).toMatchObject({ cardId: 'cyan-5-a' });
  });

  it('prefere a cor que mais tem na mão', () => {
    const view = table({ hand: ['pink-1-a', 'cyan-5-a', 'cyan-7-a', 'cyan-8-a'] });
    expect(chooseUnoMove(view, never)).toMatchObject({ cardId: 'cyan-5-a' });
  });

  it('no coringa, escolhe a cor que mais sobra na mão', () => {
    const view = table({ hand: ['wild-a', 'yellow-1-a', 'yellow-2-a', 'cyan-3-a'] });
    expect(chooseUnoMove(view, never)).toMatchObject({ cardId: 'wild-a', color: 'yellow' });
  });

  it('sem carta que sirva, compra; depois de comprar sem servir, passa', () => {
    const view = table({ hand: ['cyan-3-a', 'yellow-1-a'] });
    expect(chooseUnoMove(view, never)).toEqual({ game: 'uno', type: 'drawCard' });
    const drawn = table({ hand: ['cyan-3-a', 'pink-9-a'], phase: { drawnCardId: 'cyan-3-a' } });
    expect(chooseUnoMove(drawn, never)).toEqual({ game: 'uno', type: 'passTurn' });
  });

  it('depois de comprar, só joga a carta comprada', () => {
    const view = table({
      hand: ['pink-9-a', 'pink-1-a', 'cyan-2-a'],
      phase: { drawnCardId: 'pink-1-a' },
    });
    expect(chooseUnoMove(view, never)).toMatchObject({ cardId: 'pink-1-a' });
  });

  it('com acúmulo, responde com +2 ou paga', () => {
    const top = 'pink-drawTwo-a';
    const answer = table({
      hand: ['cyan-drawTwo-a', 'pink-3-a', 'cyan-1-a'],
      top,
      phase: { drawPenalty: 2 },
    });
    expect(chooseUnoMove(answer, never)).toMatchObject({ cardId: 'cyan-drawTwo-a' });
    const pay = table({ hand: ['pink-3-a'], top, phase: { drawPenalty: 2 }, calledLastCard: true });
    expect(chooseUnoMove(pay, never)).toEqual({ game: 'uno', type: 'drawCard' });
  });

  it('grita "SUN!" antes de ficar com 1 carta e depois joga', () => {
    const view = table({ hand: ['pink-1-a', 'cyan-3-a'] });
    expect(chooseUnoMove(view, never)).toEqual({ game: 'uno', type: 'callLastCard' });
    const called = table({ hand: ['pink-1-a', 'cyan-3-a'], calledLastCard: true });
    expect(chooseUnoMove(called, never)).toMatchObject({ type: 'playCard', cardId: 'pink-1-a' });
  });

  it('às vezes esquece de gritar "SUN!"', () => {
    const view = table({ hand: ['pink-1-a', 'cyan-3-a'] });
    expect(chooseUnoMove(view, always)).toMatchObject({ type: 'playCard' });
  });

  it('com 1 carta sem ter avisado, avisa até fora da vez', () => {
    const view = table({ hand: ['cyan-3-a'], current: 'p1' });
    expect(chooseUnoMove(view, never)).toEqual({ game: 'uno', type: 'callLastCard' });
  });

  it('aperta "Pegou!" em quem ficou com 1 carta sem avisar', () => {
    const risky = table({
      hand: ['cyan-3-a', 'cyan-4-a'],
      current: 'p2',
      otherHands: [1, 5],
      phase: { lastCardRisk: 'p1' },
    });
    expect(chooseUnoMove(risky, always)).toEqual({
      game: 'uno',
      type: 'catchLastCard',
      targetId: 'p1',
    });
    expect(chooseUnoMove(risky, never)).toBeNull();
  });

  it('fora da vez não faz nada, a não ser cortar com uma carta idêntica (regra ligada)', () => {
    const hand = ['pink-5-b', 'cyan-3-a'];
    expect(chooseUnoMove(table({ hand, current: 'p1' }), always)).toBeNull();
    const jumpIn = table({ hand, current: 'p1', rules: { jumpIn: true } });
    expect(chooseUnoMove(jumpIn, always)).toMatchObject({ cardId: 'pink-5-b' });
  });

  it('na Troca de Deck, troca com quem tem menos cartas', () => {
    const view = table({ hand: ['deckSwap-a', 'cyan-1-a', 'cyan-2-a'], otherHands: [6, 2] });
    expect(chooseUnoMove(view, never)).toMatchObject({ cardId: 'deckSwap-a', targetId: 'p2' });
  });

  it('com o Espelho, junta as cartas que combinam', () => {
    const view = table({
      hand: ['pink-1-a', 'cyan-1-a', 'yellow-8-a', 'yellow-9-a'],
      rules: { mirror: true },
    });
    expect(chooseUnoMove(view, never)).toMatchObject({
      cardId: 'pink-1-a',
      chainIds: ['cyan-1-a'],
    });
  });

  it('a jogada segura é comprar (ou passar, depois de comprar), e só na própria vez', () => {
    expect(fallbackUnoMove(table({ hand: ['cyan-3-a'] }))).toEqual({
      game: 'uno',
      type: 'drawCard',
    });
    expect(fallbackUnoMove(table({ hand: ['cyan-3-a'], current: 'p1' }))).toBeNull();
  });

  it('não joga fora de uma mão', () => {
    const view: UnoView = { ...table({ hand: [] }), phase: { kind: 'lobby' } };
    expect(chooseUnoMove(view, createSeededRandom(1))).toBeNull();
  });
});
