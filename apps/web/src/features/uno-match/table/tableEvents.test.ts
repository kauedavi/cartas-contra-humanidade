import { DEFAULT_UNO_SETTINGS, type UnoCard } from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { describe, expect, it } from 'vitest';
import {
  bluffShout,
  CAUGHT_SHOUT,
  SUN_SHOUT,
  challengeFailedShout,
  drawFlightsBetween,
  nextDiscard,
  shoutsBetween,
} from './tableEvents';
import { VISIBLE_DISCARDS } from './unoTableLayout';

const card = (id: string, value = 7): UnoCard => ({ id, kind: 'number', color: 'pink', value });
const drawFour: UnoCard = { id: 'wildDrawFour-a', kind: 'wildDrawFour' };

const player = (id: string, handSize: number, calledLastCard = false) => ({
  id,
  name: id,
  score: 0,
  status: 'active' as const,
  connected: true,
  handSize,
  calledLastCard,
});

interface ViewOptions {
  top?: UnoCard;
  currentId?: string;
  handNumber?: number;
  sizes?: Readonly<Record<string, number>>;
  called?: readonly string[];
  lastCardRisk?: string | null;
  drawFourBy?: string | null;
  drawPenalty?: number;
  lastPlay?: { playedBy: string; cards: UnoCard[] } | null;
}

/** Visão da Ana numa mesa com Ana, Bia e Caio. */
function view({
  top = card('pink-7-a'),
  currentId = 'ana',
  handNumber = 1,
  sizes = {},
  called = [],
  lastCardRisk = null,
  drawFourBy = null,
  drawPenalty = 0,
  lastPlay = null,
}: ViewOptions = {}): UnoView {
  return {
    game: 'uno',
    playerId: 'ana',
    hand: [],
    players: ['ana', 'bia', 'caio'].map((id) => player(id, sizes[id] ?? 5, called.includes(id))),
    settings: DEFAULT_UNO_SETTINGS,
    handNumber,
    drawPileSize: 60,
    phase: {
      kind: 'turn',
      currentId,
      direction: 1,
      color: 'pink',
      topCard: top,
      deadline: null,
      drawPenalty,
      lastCardRisk,
      drawFourBy,
      drawnCardId: null,
      penaltyFloor: 0,
      penaltyFrom: null,
      topEffect: null,
      effects: [],
      revealedHands: [],
      peek: null,
      miss: null,
      lastPlay,
    },
  };
}

describe('descarte na mesa', () => {
  it('a primeira carta da mão foi virada do monte (ninguém a jogou)', () => {
    expect(nextDiscard([], null, view())).toEqual([{ card: card('pink-7-a'), playedBy: null }]);
  });

  it('carta nova no topo foi jogada por quem estava na vez', () => {
    const before = view({ currentId: 'bia' });
    const after = view({ top: card('pink-3-a', 3), currentId: 'caio' });
    const history = nextDiscard(nextDiscard([], null, before), before, after);
    expect(history.map((entry) => entry.playedBy)).toEqual([null, 'bia']);
  });

  it('a última jogada diz quem jogou (no Corte, não é quem estava na vez)', () => {
    const before = view({ currentId: 'bia' });
    const top = card('pink-7-b');
    const after = view({ top, currentId: 'ana', lastPlay: { playedBy: 'caio', cards: [top] } });
    const history = nextDiscard(nextDiscard([], null, before), before, after);
    expect(history.at(-1)).toEqual({ card: top, playedBy: 'caio' });
  });

  it('uma jogada com várias cartas põe todas no descarte, na ordem', () => {
    const before = view({ currentId: 'bia' });
    const cards = [card('pink-9-a', 9), card('pink-9-b', 9)];
    const after = view({ top: cards[1], lastPlay: { playedBy: 'bia', cards } });
    const history = nextDiscard(nextDiscard([], null, before), before, after);
    expect(history.map((entry) => entry.card.id)).toEqual(['pink-7-a', 'pink-9-a', 'pink-9-b']);
  });

  it('o mesmo topo não repete a carta', () => {
    const before = view();
    const history = nextDiscard([], null, before);
    expect(nextDiscard(history, before, view({ currentId: 'bia' }))).toBe(history);
  });

  it('guarda só as últimas cartas visíveis', () => {
    let previous = view();
    let history = nextDiscard([], null, previous);
    for (let index = 0; index < VISIBLE_DISCARDS + 3; index += 1) {
      const next = view({ top: card(`pink-x-${index}`) });
      history = nextDiscard(history, previous, next);
      previous = next;
    }
    expect(history).toHaveLength(VISIBLE_DISCARDS);
    expect(history.at(-1)?.card.id).toBe(`pink-x-${VISIBLE_DISCARDS + 2}`);
  });

  it('numa mão nova, o descarte recomeça', () => {
    const before = view();
    const history = nextDiscard(nextDiscard([], null, before), before, view({ top: card('b') }));
    const next = view({ top: card('c'), handNumber: 2 });
    expect(nextDiscard(history, view({ top: card('b') }), next)).toEqual([
      { card: card('c'), playedBy: null },
    ]);
  });
});

describe('compras voando', () => {
  it('quem teve a mão aumentada comprou cartas', () => {
    const flights = drawFlightsBetween(view(), view({ sizes: { bia: 9 } }));
    expect(flights).toEqual([{ playerId: 'bia', count: 4 }]);
  });

  it('numa mão nova, todos recebem a mão inicial', () => {
    const flights = drawFlightsBetween(
      view({ sizes: { ana: 0, bia: 3, caio: 2 } }),
      view({ handNumber: 2, sizes: { ana: 7, bia: 7, caio: 7 } }),
    );
    expect(flights.map((flight) => flight.count)).toEqual([7, 7, 7]);
  });

  it('sem visão anterior, nada voa', () => {
    expect(drawFlightsBetween(null, view())).toEqual([]);
  });

  it('com a regra 7 e 0, a troca de mãos de um 7 não vira compra', () => {
    const sevenZero = {
      ...DEFAULT_UNO_SETTINGS,
      houseRules: { ...DEFAULT_UNO_SETTINGS.houseRules, sevenZero: true },
    };
    const before = { ...view({ sizes: { ana: 3, bia: 8 } }), settings: sevenZero };
    const after = {
      ...view({ top: card('cyan-7-a'), currentId: 'bia', sizes: { ana: 8, bia: 2 } }),
      settings: sevenZero,
    };
    expect(drawFlightsBetween(before, after)).toEqual([]);
  });
});

describe('gritos', () => {
  it('quem avisou "SUN!" grita', () => {
    const shouts = shoutsBetween(
      view({ sizes: { bia: 1 } }),
      view({ sizes: { bia: 1 }, called: ['bia'] }),
    );
    expect(shouts).toEqual([{ playerId: 'bia', text: SUN_SHOUT }]);
  });

  it('quem foi pego sem avisar reclama da compra', () => {
    const before = view({ sizes: { bia: 1 }, lastCardRisk: 'bia' });
    const after = view({ sizes: { bia: 3 } });
    expect(shoutsBetween(before, after)).toEqual([{ playerId: 'bia', text: CAUGHT_SHOUT }]);
  });

  it('comprar normalmente não é ser pego', () => {
    expect(shoutsBetween(view({ sizes: { bia: 1 } }), view({ sizes: { bia: 3 } }))).toEqual([]);
  });

  it('desafio do +4: quem blefou compra 4 e reclama', () => {
    const before = view({ top: drawFour, currentId: 'bia', drawFourBy: 'ana', drawPenalty: 4 });
    const after = view({ top: drawFour, currentId: 'bia', sizes: { ana: 9 } });
    expect(shoutsBetween(before, after)).toEqual([{ playerId: 'ana', text: bluffShout(4) }]);
  });

  it('desafio do +4: quem desafiou um +4 legal compra o acúmulo mais 2', () => {
    const before = view({ top: drawFour, currentId: 'bia', drawFourBy: 'ana', drawPenalty: 4 });
    const after = view({ top: drawFour, currentId: 'caio', sizes: { bia: 11 } });
    expect(shoutsBetween(before, after)).toEqual([
      { playerId: 'bia', text: challengeFailedShout(6) },
    ]);
  });

  it('desafio do +10: quem blefou compra 10', () => {
    const drawTen: UnoCard = { id: 'supernova-drawTen-a', kind: 'drawTen' };
    const before = view({ top: drawTen, currentId: 'bia', drawFourBy: 'ana', drawPenalty: 10 });
    const after = view({ top: drawTen, currentId: 'bia', sizes: { ana: 15 } });
    expect(shoutsBetween(before, after)).toEqual([{ playerId: 'ana', text: bluffShout(10) }]);
  });

  it('pagar o +4 sem desafiar não é desafio', () => {
    const before = view({ top: drawFour, currentId: 'bia', drawFourBy: 'ana', drawPenalty: 4 });
    const after = view({ top: drawFour, currentId: 'caio', sizes: { bia: 9 } });
    expect(shoutsBetween(before, after)).toEqual([]);
  });
});
