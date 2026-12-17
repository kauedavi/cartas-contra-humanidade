import { DEFAULT_UNO_SETTINGS, type UnoCard } from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { describe, expect, it } from 'vitest';
import {
  canCallSun,
  canChallenge,
  cardLabel,
  catchTargetId,
  handCardLabel,
  playableCardIds,
  targetsFor,
  turnActions,
} from './unoMatchView';

const pink7: UnoCard = { id: 'pink-7-a', kind: 'number', color: 'pink', value: 7 };
const cyan7: UnoCard = { id: 'cyan-7-a', kind: 'number', color: 'cyan', value: 7 };
const cyan2: UnoCard = { id: 'cyan-2-a', kind: 'number', color: 'cyan', value: 2 };
const pinkDrawTwo: UnoCard = { id: 'pink-drawTwo-a', kind: 'drawTwo', color: 'pink' };
const wild: UnoCard = { id: 'wild-a', kind: 'wild' };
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

/** Visão da Ana com o topo "7 Rosa"; `turn` muda os dados da vez. */
function view(
  hand: readonly UnoCard[],
  turn: Partial<Extract<UnoView['phase'], { kind: 'turn' }>> = {},
): UnoView {
  return {
    game: 'uno',
    playerId: 'ana',
    hand,
    players: [player('ana', hand.length), player('bia', 5)],
    settings: DEFAULT_UNO_SETTINGS,
    handNumber: 1,
    drawPileSize: 80,
    phase: {
      kind: 'turn',
      currentId: 'ana',
      direction: 1,
      color: 'pink',
      topCard: pink7,
      deadline: null,
      drawPenalty: 0,
      lastCardRisk: null,
      drawFourBy: null,
      drawnCardId: null,
      penaltyFloor: 0,
      penaltyFrom: null,
      topEffect: null,
      effects: [],
      revealedHands: [],
      peek: null,
      miss: null,
      lastPlay: null,
      ...turn,
    },
  };
}

describe('cartas que dá para jogar', () => {
  it('na sua vez, destaca as que combinam por cor, número ou coringa', () => {
    const ids = playableCardIds(view([cyan7, cyan2, pinkDrawTwo, wild]));
    expect([...ids]).toEqual([cyan7.id, pinkDrawTwo.id, wild.id]);
  });

  it('fora da sua vez, nenhuma', () => {
    expect(playableCardIds(view([cyan7, wild], { currentId: 'bia' })).size).toBe(0);
  });

  it('depois de comprar, só a carta comprada', () => {
    const ids = playableCardIds(view([cyan7, wild], { drawnCardId: wild.id }));
    expect([...ids]).toEqual([wild.id]);
  });

  it('com acúmulo pendente, só as respostas de +2/+4', () => {
    const ids = playableCardIds(
      view([cyan7, pinkDrawTwo, drawFour, wild], { topCard: pinkDrawTwo, drawPenalty: 2 }),
    );
    expect([...ids]).toEqual([pinkDrawTwo.id, drawFour.id]);
  });

  it('sem a regra Acumular, um +4 à espera de desafio não deixa jogar nada', () => {
    const pending = view([drawFour], { topCard: drawFour, drawPenalty: 4, drawFourBy: 'bia' });
    const noStacking = {
      ...pending,
      settings: {
        ...DEFAULT_UNO_SETTINGS,
        houseRules: { ...DEFAULT_UNO_SETTINGS.houseRules, stacking: false },
      },
    };
    expect(playableCardIds(noStacking).size).toBe(0);
  });

  it('com o Corte, fora da vez, destaca só as cartas idênticas à do topo', () => {
    const otherPink7: UnoCard = { id: 'pink-7-b', kind: 'number', color: 'pink', value: 7 };
    const outOfTurn = view([otherPink7, cyan7, wild], { currentId: 'bia' });
    const withJumpIn = {
      ...outOfTurn,
      settings: {
        ...DEFAULT_UNO_SETTINGS,
        houseRules: { ...DEFAULT_UNO_SETTINGS.houseRules, jumpIn: true },
      },
    };
    expect([...playableCardIds(withJumpIn)]).toEqual([otherPink7.id]);
    expect(playableCardIds(outOfTurn).size).toBe(0);
  });
});

describe('regras da casa', () => {
  it('só quem recebeu o +4 pode desafiar, e só enquanto vale', () => {
    expect(canChallenge(view([cyan2], { drawFourBy: 'bia' }))).toBe(true);
    expect(canChallenge(view([cyan2], { drawFourBy: 'bia', currentId: 'bia' }))).toBe(false);
    expect(canChallenge(view([cyan2]))).toBe(false);
  });

  it('o 7 troca com os outros jogadores da mão, nunca com quem espera a próxima', () => {
    const base = view([pink7]);
    const withWaiting = {
      ...base,
      players: [...base.players, { ...player('caio', 0), status: 'waiting' as const }],
    };
    expect(targetsFor(withWaiting, 'swap').map((p) => p.id)).toEqual(['bia']);
  });

  it('cartas de pacote com alvo só miram quem está conectado; a troca de mão vale para quem caiu', () => {
    const base = view([pink7]);
    const offline = {
      ...base,
      players: [...base.players, { ...player('caio', 4), connected: false }],
    };
    expect(targetsFor(offline, 'pack').map((p) => p.id)).toEqual(['bia']);
    expect(targetsFor(offline, 'swap').map((p) => p.id)).toEqual(['bia', 'caio']);
    expect(targetsFor(offline, 'none')).toEqual([]);
  });
});

describe('efeitos dos pacotes na mão (seção 2.7)', () => {
  const pinkSix: UnoCard = { id: 'supernova-drawSix-pink', kind: 'drawSix', color: 'pink' };

  it('Trava de Cor: só a cor travada acende (nem coringas)', () => {
    const locked = view([cyan7, pink7, wild], {
      effects: [{ kind: 'colorLock', playerId: 'ana', color: 'cyan' }],
    });
    expect([...playableCardIds(locked)]).toEqual([cyan7.id]);
  });

  it('Gravidade: coringas e cartas sem cor apagam', () => {
    const heavy = view([pink7, wild, drawFour], { effects: [{ kind: 'gravity', ownerId: 'bia' }] });
    expect([...playableCardIds(heavy)]).toEqual([pink7.id]);
  });

  it('Apagão Solar: sem saber a cor, as coloridas ficam acesas', () => {
    const blind = view([cyan2, wild], {
      color: null,
      effects: [{ kind: 'blackout', ownerId: 'bia' }],
    });
    expect(playableCardIds(blind)).toEqual(new Set([cyan2.id, wild.id]));
  });

  it('a escada do acúmulo: sobre +6, o +2 não responde', () => {
    const stacked = view([pinkDrawTwo, pinkSix], { drawPenalty: 6, penaltyFloor: 6 });
    expect([...playableCardIds(stacked)]).toEqual([pinkSix.id]);
  });

  it('quem está congelado não corta', () => {
    const rules = { ...DEFAULT_UNO_SETTINGS.houseRules, jumpIn: true };
    const twin: UnoCard = { id: 'pink-7-b', kind: 'number', color: 'pink', value: 7 };
    const offTurn = (effects: Extract<UnoView['phase'], { kind: 'turn' }>['effects']) => ({
      ...view([twin], { currentId: 'bia', effects }),
      settings: { ...DEFAULT_UNO_SETTINGS, houseRules: rules },
    });
    expect([...playableCardIds(offTurn([]))]).toEqual([twin.id]);
    expect(playableCardIds(offTurn([{ kind: 'frozen', playerId: 'ana', turns: 2 }])).size).toBe(0);
  });
});

describe('botões da vez', () => {
  it('compra uma vez; depois de comprar, só passa', () => {
    expect(turnActions(view([cyan2]))).toEqual({ canDraw: true, canPass: false });
    expect(turnActions(view([cyan2], { drawnCardId: cyan2.id }))).toEqual({
      canDraw: false,
      canPass: true,
    });
    expect(turnActions(view([cyan2], { currentId: 'bia' }))).toEqual({
      canDraw: false,
      canPass: false,
    });
  });

  it('"SUN!" com 2 cartas na sua vez ou com 1 a qualquer momento, se ainda não avisou', () => {
    expect(canCallSun(view([cyan2, cyan7]))).toBe(true);
    expect(canCallSun(view([cyan2, cyan7], { currentId: 'bia' }))).toBe(false);
    expect(canCallSun(view([cyan2], { currentId: 'bia' }))).toBe(true);
    expect(canCallSun(view([cyan2, cyan7, wild]))).toBe(false);
    // Montando uma jogada de 2 cartas (Espelho/Sequência) que deixa 1 na mão.
    expect(canCallSun(view([cyan2, cyan7, wild]), 2)).toBe(true);

    const called = { ...view([cyan2]), players: [player('ana', 1, true), player('bia', 5)] };
    expect(canCallSun(called)).toBe(false);
  });

  it('"Pegou!" aponta quem esqueceu de avisar, nunca você mesmo', () => {
    expect(catchTargetId(view([cyan2], { lastCardRisk: 'bia' }))).toBe('bia');
    expect(catchTargetId(view([cyan2], { lastCardRisk: 'ana' }))).toBeNull();
    expect(catchTargetId(view([cyan2]))).toBeNull();
  });
});

describe('textos das cartas', () => {
  it.each<[UnoCard, string]>([
    [pink7, '7 Rosa'],
    [pinkDrawTwo, '+2 Rosa'],
    [{ id: 'x', kind: 'skip', color: 'cyan' }, 'Pular Ciano'],
    [wild, 'Coringa'],
    [drawFour, 'Coringa +4'],
    [{ id: 'deckSwap-a', kind: 'deckSwap' }, 'Troca de Deck'],
    [{ id: 'eclipse-heist-cyan', kind: 'heist', color: 'cyan' }, 'Assalto Ciano'],
    [{ id: 'supernova-drawTen-a', kind: 'drawTen' }, '+10'],
    [{ id: 'orbit-solarBlackout-a', kind: 'solarBlackout' }, 'Apagão Solar'],
  ])('%o', (card, label) => {
    expect(cardLabel(card)).toBe(label);
  });
});

describe('nome das cartas da mão', () => {
  it('diz o que o clique faz', () => {
    const idle = { isPlayable: false, order: null, isChaining: false };
    expect(handCardLabel(pink7, idle)).toBe('7 Rosa');
    expect(handCardLabel(pink7, { ...idle, isPlayable: true })).toBe('Jogar 7 Rosa');
    expect(handCardLabel(pink7, { ...idle, isPlayable: true, isChaining: true })).toBe(
      'Juntar 7 Rosa à jogada',
    );
    expect(handCardLabel(pink7, { isPlayable: true, order: 2, isChaining: true })).toBe(
      '7 Rosa: 2ª carta da jogada (clique para tirar)',
    );
  });
});
