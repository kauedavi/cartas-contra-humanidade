import { describe, expect, it } from 'vitest';
import { cardPoints } from '../cards';
import type { UnoEffect } from '../effects';
import {
  BLACKOUT_MISS_PENALTY,
  COMET_BONUS,
  CONSTELLATION_DRAW,
  SATELLITE_TURNS,
} from '../packRules';
import { unoDeckSize } from '../packs';
import type { UnoGameState } from '../state';
import {
  act,
  card,
  countCards,
  effectsOf,
  expectError,
  FILLER_HANDS,
  handIds,
  handOf,
  rigged,
  turnOf,
  type SettingsOverrides,
} from '../testing/fixtures';
import { getUnoPlayerView } from '../views';

const orbit = (houseRules: SettingsOverrides['houseRules'] = {}): SettingsOverrides => ({
  packs: { orbit: true },
  houseRules: { drawUntilPlayable: false, ...houseRules },
});
const DECK = unoDeckSize({ eclipse: false, supernova: false, orbit: true });
const [F1, F2, F3, F4] = FILLER_HANDS;

/** Três jogadores, topo rosa, com os efeitos dados já na mesa. */
const table = (
  hands: readonly (readonly string[])[],
  effects: readonly UnoEffect[] = [],
  settings = orbit(),
) => rigged({ hands, top: 'pink-5-a', effects, settings });

const colorSeenBy = (state: UnoGameState, playerId: string) => {
  const { phase } = getUnoPlayerView(state, playerId);
  if (phase.kind !== 'turn') throw new Error('fora da vez');
  return phase.color;
};

describe('Órbita: Satélite', () => {
  it('nas próximas 3 vezes do alvo, cada carta de ação que ele joga faz ele comprar 1', () => {
    const watched = act(table([['orbit-satellite-pink', ...F1], ['pink-skip-a', ...F2], F3]), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'orbit-satellite-pink',
      targetId: 'p2',
    });
    expect(effectsOf(watched)).toEqual([
      { kind: 'satellite', playerId: 'p2', turns: SATELLITE_TURNS },
    ]);
    const skipped = act(watched, { type: 'playCard', playerId: 'p2', cardId: 'pink-skip-a' });
    expect(handOf(skipped, 'p2')).toHaveLength(4);
    expect(turnOf(skipped).lastPlay?.notes).toEqual([{ kind: 'drew', playerId: 'p2', count: 1 }]);
    expect(effectsOf(skipped)).toEqual([
      { kind: 'satellite', playerId: 'p2', turns: SATELLITE_TURNS - 1 },
    ]);
    expect(turnOf(skipped).currentId).toBe('p1');
  });

  it('número não custa nada, e o contador cai a cada vez do alvo, jogue ele ou não', () => {
    const state = table(
      [['pink-1-b', ...F1], F2, F3],
      [{ kind: 'satellite', playerId: 'p1', turns: 2 }],
    );
    const played = act(state, { type: 'playCard', playerId: 'p1', cardId: 'pink-1-b' });
    expect(handOf(played, 'p1')).toHaveLength(3);
    expect(effectsOf(played)).toEqual([{ kind: 'satellite', playerId: 'p1', turns: 1 }]);

    const last = rigged({
      hands: [F1, F2, F3],
      top: 'pink-5-a',
      drawPile: ['cyan-9-a'],
      effects: [{ kind: 'satellite', playerId: 'p1', turns: 1 }],
      settings: orbit(),
    });
    const drew = act(last, { type: 'drawCard', playerId: 'p1' });
    expect(turnOf(drew).currentId).toBe('p2');
    expect(effectsOf(drew)).toEqual([]);
  });

  it('no Espelho, cada carta de ação da jogada conta', () => {
    const state = rigged({
      hands: [['pink-skip-a', 'cyan-skip-a', ...F1], F2, F3, F4],
      top: 'pink-5-a',
      effects: [{ kind: 'satellite', playerId: 'p1', turns: 3 }],
      settings: orbit({ mirror: true }),
    });
    const played = act(state, {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'pink-skip-a',
      chainIds: ['cyan-skip-a'],
    });
    expect(handOf(played, 'p1')).toHaveLength(5);
    expect(turnOf(played).currentId).toBe('p4');
  });

  it('jogar outro Satélite no mesmo alvo renova as 3 vezes', () => {
    const state = act(
      table(
        [['orbit-satellite-pink', ...F1], F2, F3],
        [{ kind: 'satellite', playerId: 'p2', turns: 1 }],
      ),
      { type: 'playCard', playerId: 'p1', cardId: 'orbit-satellite-pink', targetId: 'p2' },
    );
    expect(effectsOf(state)).toEqual([
      { kind: 'satellite', playerId: 'p2', turns: SATELLITE_TURNS },
    ]);
  });
});

describe('Órbita: Escudo Orbital', () => {
  it('fica com quem jogou', () => {
    const state = act(table([['orbit-orbitalShield-a', ...F1], F2, F3]), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'orbit-orbitalShield-a',
      color: 'pink',
    });
    expect(effectsOf(state)).toEqual([{ kind: 'shield', playerId: 'p1' }]);
    expect(turnOf(state).currentId).toBe('p2');
  });

  it('desfaz um acúmulo inteiro, como o Anular, e se gasta', () => {
    const state = act(
      table([['pink-drawTwo-a', ...F1], F2, F3], [{ kind: 'shield', playerId: 'p2' }]),
      { type: 'playCard', playerId: 'p1', cardId: 'pink-drawTwo-a' },
    );
    expect(turnOf(state)).toMatchObject({ currentId: 'p2', drawPenalty: 0 });
    expect(handOf(state, 'p2')).toHaveLength(3);
    expect(effectsOf(state)).toEqual([]);
    expect(turnOf(state).lastPlay?.notes).toEqual([{ kind: 'shielded', playerId: 'p2' }]);
  });

  it('bloqueia um Pular: o ataque para no escudo, e o dono dele joga', () => {
    const state = act(
      table([['pink-skip-a', ...F1], F2, F3], [{ kind: 'shield', playerId: 'p2' }]),
      { type: 'playCard', playerId: 'p1', cardId: 'pink-skip-a' },
    );
    expect(turnOf(state).currentId).toBe('p2');
    expect(effectsOf(state)).toEqual([]);
  });

  it('bloqueia as cartas com alvo que atacam (Satélite, Cometa, Mira, Assalto...)', () => {
    const satellite = act(
      table([['orbit-satellite-pink', ...F1], F2, F3], [{ kind: 'shield', playerId: 'p2' }]),
      { type: 'playCard', playerId: 'p1', cardId: 'orbit-satellite-pink', targetId: 'p2' },
    );
    expect(effectsOf(satellite)).toEqual([]);
    expect(turnOf(satellite).lastPlay?.notes).toEqual([{ kind: 'shielded', playerId: 'p2' }]);

    const allPacks = { ...orbit(), packs: { eclipse: true, orbit: true } };
    const heist = act(
      table(
        [['eclipse-heist-pink', ...F1], F2, F3],
        [{ kind: 'shield', playerId: 'p3' }],
        allPacks,
      ),
      { type: 'playCard', playerId: 'p1', cardId: 'eclipse-heist-pink', targetId: 'p3' },
    );
    expect(handIds(heist, 'p3')).toEqual(F3);
    expect(effectsOf(heist)).toEqual([]);
  });

  it('bloqueia a troca do 7 e a Troca de Deck, mas não a passagem do 0', () => {
    const shielded: UnoEffect[] = [{ kind: 'shield', playerId: 'p2' }];
    const sevenZero = orbit({ sevenZero: true });
    const seven = act(table([['pink-7-a', ...F1], F2, F3], shielded, sevenZero), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'pink-7-a',
      targetId: 'p2',
    });
    expect(handIds(seven, 'p1')).toEqual(F1);
    expect(handIds(seven, 'p2')).toEqual(F2);
    expect(effectsOf(seven)).toEqual([]);

    const swap = act(table([['deckSwap-a', ...F1], F2, F3], shielded), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'deckSwap-a',
      targetId: 'p2',
      color: 'pink',
    });
    expect(handIds(swap, 'p1')).toEqual(F1);
    expect(effectsOf(swap)).toEqual([]);

    const zero = act(table([['pink-0-a', ...F1], F2, F3], shielded, sevenZero), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'pink-0-a',
    });
    expect(handIds(zero, 'p2')).toEqual(F1);
    expect(effectsOf(zero)).toEqual(shielded);
  });
});

describe('Órbita: Gravidade', () => {
  it('durante uma volta, ninguém joga cartas sem cor', () => {
    const start = table([
      ['orbit-gravity-pink', ...F1],
      ['wild-a', 'pink-1-b', ...F2],
      ['wildDrawFour-a', 'pink-2-b', ...F3],
    ]);
    const heavy = act(start, { type: 'playCard', playerId: 'p1', cardId: 'orbit-gravity-pink' });
    expect(effectsOf(heavy)).toEqual([{ kind: 'gravity', ownerId: 'p1' }]);
    expectError(
      heavy,
      { type: 'playCard', playerId: 'p2', cardId: 'wild-a', color: 'cyan' },
      'gravity-active',
    );
    const p2 = act(heavy, { type: 'playCard', playerId: 'p2', cardId: 'pink-1-b' });
    expectError(
      p2,
      { type: 'playCard', playerId: 'p3', cardId: 'wildDrawFour-a', color: 'cyan' },
      'gravity-active',
    );
    const back = act(p2, { type: 'playCard', playerId: 'p3', cardId: 'pink-2-b' });
    expect(turnOf(back).currentId).toBe('p1');
    expect(effectsOf(back)).toEqual([]);
  });

  it('com Comprar até poder, compra até sair uma carta que não é coringa', () => {
    const state = rigged({
      hands: [F1, F2, F3],
      top: 'pink-5-a',
      drawPile: ['wild-a', 'pink-1-b'],
      effects: [{ kind: 'gravity', ownerId: 'p3' }],
      settings: orbit({ drawUntilPlayable: true }),
    });
    const drew = act(state, { type: 'drawCard', playerId: 'p1' });
    expect(handIds(drew, 'p1')).toEqual([...F1, 'wild-a', 'pink-1-b']);
    expect(turnOf(drew).drawnCardId).toBe('pink-1-b');
  });
});

describe('Órbita: Sol Nascente', () => {
  it('quem joga escolhe a cor, que fica valendo por uma volta', () => {
    const state = act(table([['orbit-risingSun-a', ...F1], F2, F3]), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'orbit-risingSun-a',
      color: 'cyan',
    });
    expect(effectsOf(state)).toEqual([{ kind: 'risingSun', ownerId: 'p1', color: 'cyan' }]);
    expect(turnOf(state).color).toBe('cyan');
  });

  it('cartas da cor entram sobre qualquer carta e passam a valer; as outras seguem a regra', () => {
    const state = table(
      [['cyan-9-a', 'yellow-9-b', ...F1], ['cyan-8-a', ...F2], F3],
      [{ kind: 'risingSun', ownerId: 'p3', color: 'cyan' }],
    );
    expectError(
      state,
      { type: 'playCard', playerId: 'p1', cardId: 'yellow-9-b' },
      'card-not-playable',
    );
    const played = act(state, { type: 'playCard', playerId: 'p1', cardId: 'cyan-9-a' });
    expect(turnOf(played).color).toBe('cyan');
    const ended = act(played, { type: 'playCard', playerId: 'p2', cardId: 'cyan-8-a' });
    expect(turnOf(ended).currentId).toBe('p3');
    expect(effectsOf(ended)).toEqual([]);
  });
});

describe('Órbita: Cometa', () => {
  it('o alvo compra 1 no começo de cada vez dele', () => {
    const thrown = act(table([['orbit-comet-a', ...F1], ['pink-1-b', ...F2], F3]), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'orbit-comet-a',
      targetId: 'p3',
      color: 'pink',
    });
    expect(effectsOf(thrown)).toEqual([{ kind: 'comet', playerId: 'p3' }]);
    const p3Turn = act(thrown, { type: 'playCard', playerId: 'p2', cardId: 'pink-1-b' });
    expect(turnOf(p3Turn).currentId).toBe('p3');
    expect(handOf(p3Turn, 'p3')).toHaveLength(4);
    expect(turnOf(p3Turn).lastPlay?.notes).toEqual([{ kind: 'drew', playerId: 'p3', count: 1 }]);
    expect(countCards(p3Turn)).toBe(DECK);
  });

  it('quem está com o Cometa passa ele ao próximo jogando uma carta de ação (número não)', () => {
    const holding: UnoEffect[] = [{ kind: 'comet', playerId: 'p1' }];
    const number = act(table([['pink-1-b', ...F1], F2, F3], holding), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'pink-1-b',
    });
    expect(effectsOf(number)).toEqual(holding);

    const passed = act(table([['pink-skip-a', ...F1], F2, F3], holding), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'pink-skip-a',
    });
    expect(effectsOf(passed)).toEqual([{ kind: 'comet', playerId: 'p2' }]);
    expect(turnOf(passed).currentId).toBe('p3');
    expect(turnOf(passed).lastPlay?.notes).toEqual([{ kind: 'comet', playerId: 'p2' }]);
  });

  it('um Escudo Orbital no caminho desfaz o Cometa', () => {
    const state = act(
      table(
        [['pink-skip-a', ...F1], F2, F3],
        [
          { kind: 'comet', playerId: 'p1' },
          { kind: 'shield', playerId: 'p2' },
        ],
      ),
      { type: 'playCard', playerId: 'p1', cardId: 'pink-skip-a' },
    );
    expect(effectsOf(state)).toEqual([]);
    expect(turnOf(state).lastPlay?.notes).toEqual([
      { kind: 'shielded', playerId: 'p2' },
      { kind: 'comet', playerId: null },
    ]);
  });

  it('no modo Pontos, quem fica com o Cometa no fim da mão dá 20 pontos ao vencedor', () => {
    const finish = (effects: readonly UnoEffect[], settings = orbit()) =>
      act(table([['pink-1-b'], F2, F3], effects, settings), {
        type: 'playCard',
        playerId: 'p1',
        cardId: 'pink-1-b',
      });
    const cards = [...F2, ...F3].map((id) => cardPoints(card(id))).reduce((a, b) => a + b, 0);

    const points = finish([{ kind: 'comet', playerId: 'p2' }]);
    expect(points.phase).toEqual({
      kind: 'handOver',
      winnerId: 'p1',
      points: cards + COMET_BONUS,
      cometHolderId: 'p2',
    });
    const own = finish([{ kind: 'comet', playerId: 'p1' }]);
    expect(own.phase).toMatchObject({ points: cards, cometHolderId: null });
    const single = finish([{ kind: 'comet', playerId: 'p2' }], {
      ...orbit(),
      scoring: 'singleHand',
    });
    expect(single.phase).toMatchObject({ kind: 'gameOver', points: cards, cometHolderId: null });
  });
});

describe('Órbita: Lua Cheia', () => {
  it('durante uma volta, cada número combina com 9 − ele, e números iguais deixam de combinar', () => {
    const start = table([
      ['orbit-fullMoon-pink', ...F1],
      ['pink-2-b', ...F2],
      ['cyan-2-a', 'cyan-7-a', ...F3],
    ]);
    const moon = act(start, { type: 'playCard', playerId: 'p1', cardId: 'orbit-fullMoon-pink' });
    expect(effectsOf(moon)).toEqual([{ kind: 'fullMoon', ownerId: 'p1' }]);
    const two = act(moon, { type: 'playCard', playerId: 'p2', cardId: 'pink-2-b' });
    expectError(two, { type: 'playCard', playerId: 'p3', cardId: 'cyan-2-a' }, 'card-not-playable');
    const seven = act(two, { type: 'playCard', playerId: 'p3', cardId: 'cyan-7-a' });
    expect(turnOf(seven)).toMatchObject({ currentId: 'p1', color: 'cyan' });
    expect(effectsOf(seven)).toEqual([]);
  });
});

describe('Órbita: Constelação', () => {
  const mission = (progress: number, isAwaiting: boolean): UnoEffect => ({
    kind: 'constellation',
    playerId: 'p1',
    color: 'pink',
    progress,
    isAwaiting,
  });

  it('acende uma estrela em cada vez em que o dono joga a cor dela', () => {
    const lit = act(
      table([
        ['orbit-constellation-pink', 'pink-3-b', ...F1],
        ['pink-1-b', ...F2],
      ]),
      {
        type: 'playCard',
        playerId: 'p1',
        cardId: 'orbit-constellation-pink',
      },
    );
    expect(effectsOf(lit)).toEqual([mission(0, false)]);
    const p1Turn = act(lit, { type: 'playCard', playerId: 'p2', cardId: 'pink-1-b' });
    expect(effectsOf(p1Turn)).toEqual([mission(0, true)]);
    const star = act(p1Turn, { type: 'playCard', playerId: 'p1', cardId: 'pink-3-b' });
    expect(effectsOf(star)).toEqual([mission(1, false)]);
  });

  it('na terceira estrela, todos os outros compram 2', () => {
    const state = act(table([['pink-1-b', ...F1], F2, F3], [mission(2, true)]), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'pink-1-b',
    });
    expect(effectsOf(state)).toEqual([]);
    expect(handOf(state, 'p2')).toHaveLength(3 + CONSTELLATION_DRAW);
    expect(handOf(state, 'p3')).toHaveLength(3 + CONSTELLATION_DRAW);
    expect(turnOf(state).lastPlay?.notes).toEqual([
      { kind: 'constellation', isComplete: true },
      { kind: 'drew', playerId: 'p2', count: CONSTELLATION_DRAW },
      { kind: 'drew', playerId: 'p3', count: CONSTELLATION_DRAW },
    ]);
  });

  it('jogar outra cor (ou um coringa) ou comprar sem jogar apaga a Constelação', () => {
    const otherColor = act(table([['yellow-5-a', ...F1], F2, F3], [mission(1, true)]), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'yellow-5-a',
    });
    expect(effectsOf(otherColor)).toEqual([]);
    expect(turnOf(otherColor).lastPlay?.notes).toEqual([
      { kind: 'constellation', isComplete: false },
    ]);

    const wild = act(table([['wild-a', ...F1], F2, F3], [mission(1, true)]), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'wild-a',
      color: 'pink',
    });
    expect(effectsOf(wild)).toEqual([]);

    const drew = act(table([F1, F2, F3], [mission(1, true)]), { type: 'drawCard', playerId: 'p1' });
    expect(effectsOf(drew)).toEqual([]);
  });
});

describe('Órbita: Apagão Solar', () => {
  const dark = (hands: readonly (readonly string[])[], drawPile: readonly string[] = []) =>
    rigged({
      hands,
      top: 'orbit-solarBlackout-a',
      color: 'cyan',
      drawPile,
      effects: [{ kind: 'blackout', ownerId: 'p3' }],
      settings: orbit({ drawUntilPlayable: true, wildDrawFourChallenge: true }),
    });

  it('a cor escolhida fica escondida: só quem jogou a vê', () => {
    const state = act(table([['orbit-solarBlackout-a', ...F1], F2, F3]), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'orbit-solarBlackout-a',
      color: 'cyan',
    });
    expect(effectsOf(state)).toEqual([{ kind: 'blackout', ownerId: 'p1' }]);
    expect(colorSeenBy(state, 'p1')).toBe('cyan');
    expect(colorSeenBy(state, 'p2')).toBeNull();
    expect(colorSeenBy(state, 'p3')).toBeNull();
  });

  it('errar não dá erro: a carta volta, quem tentou compra 2 e passa, e todos veem', () => {
    const state = act(dark([F1, ['cyan-1-a', ...F2], F3]), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'yellow-1-a',
    });
    expect(handIds(state, 'p1').slice(0, 3)).toEqual(F1);
    expect(handOf(state, 'p1')).toHaveLength(3 + BLACKOUT_MISS_PENALTY);
    expect(turnOf(state).currentId).toBe('p2');
    expect(getUnoPlayerView(state, 'p3').phase).toMatchObject({
      miss: { playerId: 'p1', card: card('yellow-1-a') },
    });
    expect(effectsOf(state)).toEqual([{ kind: 'blackout', ownerId: 'p3' }]);
    expect(countCards(state)).toBe(DECK);
  });

  it('acaba com a primeira jogada válida, e a cor dela passa a valer', () => {
    const missed = act(dark([F1, ['cyan-1-a', ...F2], F3]), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'yellow-1-a',
    });
    const lit = act(missed, { type: 'playCard', playerId: 'p2', cardId: 'cyan-1-a' });
    expect(effectsOf(lit)).toEqual([]);
    expect(turnOf(lit)).toMatchObject({ currentId: 'p3', color: 'cyan', miss: null });
    expect(colorSeenBy(lit, 'p1')).toBe('cyan');
  });

  it('a compra é às cegas: 1 carta (mesmo com Comprar até poder), que pode ser tentada', () => {
    const drew = act(dark([F1, F2, F3], ['yellow-9-a', 'cyan-9-a']), {
      type: 'drawCard',
      playerId: 'p1',
    });
    expect(handIds(drew, 'p1')).toEqual([...F1, 'yellow-9-a']);
    expect(turnOf(drew)).toMatchObject({ currentId: 'p1', drawnCardId: 'yellow-9-a' });
    const tried = act(drew, { type: 'playCard', playerId: 'p1', cardId: 'yellow-9-a' });
    expect(handOf(tried, 'p1')).toHaveLength(4 + BLACKOUT_MISS_PENALTY);
    expect(turnOf(tried).currentId).toBe('p2');
  });

  it('coringas sempre valem, e o +4 jogado no escuro não pode ser desafiado', () => {
    const state = act(dark([['wildDrawFour-a', 'cyan-2-a', ...F1], F2, F3]), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'wildDrawFour-a',
      color: 'yellow',
    });
    expect(turnOf(state)).toMatchObject({
      currentId: 'p2',
      drawPenalty: 4,
      color: 'yellow',
      drawFourChallenge: null,
    });
    expect(effectsOf(state)).toEqual([]);
  });
});

describe('Órbita: última carta', () => {
  it('a mão acaba e os efeitos de mesa e de alvo não valem', () => {
    const state = act(table([['orbit-comet-a'], F2, F3]), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'orbit-comet-a',
      targetId: 'p2',
      color: 'pink',
    });
    expect(state.phase).toMatchObject({ kind: 'handOver', winnerId: 'p1', cometHolderId: null });
    expect(handIds(state, 'p2')).toEqual(F2);
  });
});
