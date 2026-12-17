import { describe, expect, it } from 'vitest';
import { cardPoints } from '../cards';
import type { UnoEffect } from '../effects';
import { DUEL_PENALTY, MAX_DRAW_PENALTY, METEOR_DRAW } from '../packRules';
import { unoDeckSize } from '../packs';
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
  topId,
  turnOf,
  type SettingsOverrides,
} from '../testing/fixtures';
import { getUnoPlayerView } from '../views';

const supernova = (houseRules: SettingsOverrides['houseRules'] = {}): SettingsOverrides => ({
  packs: { supernova: true },
  houseRules: { drawUntilPlayable: false, ...houseRules },
});
const DECK = unoDeckSize({ eclipse: false, supernova: true, orbit: false });
const [F1, F2, F3, F4] = FILLER_HANDS;

describe('Supernova: escada de compras', () => {
  it('o +10 é um coringa: escolhe a cor, e o próximo compra 10 e perde a vez', () => {
    const state = rigged({
      hands: [['supernova-drawTen-a', ...F1], F2, F3],
      top: 'pink-5-a',
      settings: supernova(),
    });
    const play = { type: 'playCard', playerId: 'p1', cardId: 'supernova-drawTen-a' } as const;
    expectError(state, play, 'color-required');
    const played = act(state, { ...play, color: 'cyan' });
    expect(turnOf(played)).toMatchObject({
      currentId: 'p2',
      drawPenalty: 10,
      penaltyFloor: 10,
      color: 'cyan',
    });
    const paid = act(played, { type: 'drawCard', playerId: 'p2' });
    expect(handOf(paid, 'p2')).toHaveLength(13);
    expect(turnOf(paid)).toMatchObject({ currentId: 'p3', drawPenalty: 0 });
    expect(countCards(paid)).toBe(DECK);
  });

  it('responde quem joga uma carta de compra igual ou maior que a última (+2 < +4 < +6 < +10)', () => {
    const state = rigged({
      hands: [
        ['pink-drawTwo-a', 'supernova-drawSix-pink', ...F1],
        ['wildDrawFour-b', 'supernova-drawTen-a', ...F2],
        F3,
      ],
      top: 'wildDrawFour-a',
      color: 'pink',
      drawPenalty: 4,
      settings: supernova(),
    });
    expectError(
      state,
      { type: 'playCard', playerId: 'p1', cardId: 'pink-drawTwo-a' },
      'penalty-pending',
    );
    const six = act(state, { type: 'playCard', playerId: 'p1', cardId: 'supernova-drawSix-pink' });
    expect(turnOf(six)).toMatchObject({ currentId: 'p2', drawPenalty: 10, penaltyFloor: 6 });
    expectError(
      six,
      { type: 'playCard', playerId: 'p2', cardId: 'wildDrawFour-b', color: 'cyan' },
      'penalty-pending',
    );
    const ten = act(six, {
      type: 'playCard',
      playerId: 'p2',
      cardId: 'supernova-drawTen-a',
      color: 'cyan',
    });
    expect(turnOf(ten)).toMatchObject({ currentId: 'p3', drawPenalty: 20, penaltyFloor: 10 });
  });

  it('com a Sequência, qualquer carta de compra responde e várias vão juntas, somando', () => {
    const state = rigged({
      hands: [['pink-drawTwo-a', 'supernova-drawSix-cyan', 'supernova-drawTen-a', ...F1], F2, F3],
      top: 'supernova-drawTen-b',
      color: 'pink',
      drawPenalty: 10,
      settings: supernova({ drawSequence: true }),
    });
    const played = act(state, {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'pink-drawTwo-a',
      chainIds: ['supernova-drawSix-cyan', 'supernova-drawTen-a'],
      color: 'yellow',
    });
    expect(turnOf(played)).toMatchObject({
      currentId: 'p2',
      drawPenalty: 28,
      penaltyFloor: 10,
      color: 'yellow',
    });
  });

  it('o acúmulo para no teto de 40 cartas', () => {
    const state = rigged({
      hands: [['supernova-drawTen-a', ...F1], F2, F3],
      top: 'supernova-drawTen-b',
      color: 'pink',
      drawPenalty: 36,
      settings: supernova(),
    });
    const played = act(state, {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'supernova-drawTen-a',
      color: 'cyan',
    });
    expect(turnOf(played).drawPenalty).toBe(MAX_DRAW_PENALTY);
  });

  it('o +6 é colorido: entra sobre a mesma cor ou sobre outro +6', () => {
    const state = rigged({
      hands: [['supernova-drawSix-cyan', 'supernova-drawSix-pink', ...F1], F2, F3],
      top: 'pink-5-a',
      settings: supernova(),
    });
    expectError(
      state,
      { type: 'playCard', playerId: 'p1', cardId: 'supernova-drawSix-cyan' },
      'card-not-playable',
    );
    const played = act(state, {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'supernova-drawSix-pink',
    });
    expect(turnOf(played)).toMatchObject({ currentId: 'p2', drawPenalty: 6 });

    const onSix = rigged({
      hands: [['supernova-drawSix-cyan', ...F1], F2, F3],
      top: 'supernova-drawSix-pink',
      settings: supernova(),
    });
    const six = act(onSix, { type: 'playCard', playerId: 'p1', cardId: 'supernova-drawSix-cyan' });
    expect(turnOf(six).drawPenalty).toBe(6);
  });

  it('no Espelho, dois +6 vão juntos e somam 12', () => {
    const state = rigged({
      hands: [['supernova-drawSix-pink', 'supernova-drawSix-cyan', ...F1], F2, F3],
      top: 'pink-5-a',
      settings: supernova({ mirror: true }),
    });
    const played = act(state, {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'supernova-drawSix-pink',
      chainIds: ['supernova-drawSix-cyan'],
    });
    expect(turnOf(played)).toMatchObject({ currentId: 'p2', drawPenalty: 12, color: 'cyan' });
  });
});

describe('Supernova: Desafio do +10 (RUC-5)', () => {
  const challenged = (p1: readonly string[]) =>
    act(
      rigged({
        hands: [['supernova-drawTen-a', ...p1], F2, F3],
        top: 'pink-5-a',
        settings: supernova({ wildDrawFourChallenge: true }),
      }),
      { type: 'playCard', playerId: 'p1', cardId: 'supernova-drawTen-a', color: 'cyan' },
    );

  it('blefe: quem jogou o +10 tendo a cor compra 10, e o desafiante joga normalmente', () => {
    const state = challenged(['pink-9-a', ...F1]);
    expect(turnOf(state).drawFourChallenge).toEqual({
      playedBy: 'p1',
      wasLegal: false,
      amount: 10,
    });
    const caught = act(state, { type: 'challengeDrawFour', playerId: 'p2' });
    expect(handOf(caught, 'p1')).toHaveLength(14);
    expect(turnOf(caught)).toMatchObject({ currentId: 'p2', drawPenalty: 0 });
  });

  it('desafio errado: o desafiante compra 12 e perde a vez', () => {
    const wrong = act(challenged(F1), { type: 'challengeDrawFour', playerId: 'p2' });
    expect(handOf(wrong, 'p2')).toHaveLength(15);
    expect(turnOf(wrong)).toMatchObject({ currentId: 'p3', drawPenalty: 0 });
  });
});

describe('Supernova: Congelar', () => {
  it('o alvo perde as próximas 2 vezes dele, e o contador fica na mesa', () => {
    const start = rigged({
      hands: [
        ['supernova-freeze-pink', 'pink-1-b', ...F1],
        ['pink-2-b', 'pink-3-b', ...F2],
        F3,
        ['pink-4-b', ...F4],
      ],
      top: 'pink-5-a',
      settings: supernova(),
    });
    const frozen = act(start, {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'supernova-freeze-pink',
      targetId: 'p3',
    });
    expect(effectsOf(frozen)).toEqual([{ kind: 'frozen', playerId: 'p3', turns: 2 }]);

    const first = act(frozen, { type: 'playCard', playerId: 'p2', cardId: 'pink-2-b' });
    expect(turnOf(first).currentId).toBe('p4');
    expect(effectsOf(first)).toEqual([{ kind: 'frozen', playerId: 'p3', turns: 1 }]);

    const p4 = act(first, { type: 'playCard', playerId: 'p4', cardId: 'pink-4-b' });
    const p1 = act(p4, { type: 'playCard', playerId: 'p1', cardId: 'pink-1-b' });
    const second = act(p1, { type: 'playCard', playerId: 'p2', cardId: 'pink-3-b' });
    expect(turnOf(second).currentId).toBe('p4');
    expect(effectsOf(second)).toEqual([]);
  });

  it('congelar quem já está congelado renova para 2, sem somar', () => {
    const state = rigged({
      hands: [['supernova-freeze-pink', ...F1], F2, F3],
      top: 'pink-5-a',
      effects: [{ kind: 'frozen', playerId: 'p3', turns: 1 }],
      settings: supernova(),
    });
    const renewed = act(state, {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'supernova-freeze-pink',
      targetId: 'p3',
    });
    expect(effectsOf(renewed)).toEqual([{ kind: 'frozen', playerId: 'p3', turns: 2 }]);
  });

  it('com 2 jogadores, quem congelou joga três vezes seguidas', () => {
    const state = rigged({
      hands: [['supernova-freeze-pink', 'pink-1-b', 'pink-2-b', ...F1], F2],
      top: 'pink-5-a',
      settings: supernova(),
    });
    const frozen = act(state, {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'supernova-freeze-pink',
      targetId: 'p2',
    });
    expect(turnOf(frozen).currentId).toBe('p1');
    const second = act(frozen, { type: 'playCard', playerId: 'p1', cardId: 'pink-1-b' });
    expect(turnOf(second).currentId).toBe('p1');
    const third = act(second, { type: 'playCard', playerId: 'p1', cardId: 'pink-2-b' });
    expect(turnOf(third).currentId).toBe('p2');
  });

  it('o congelado que recebe um acúmulo compra o total sem poder responder', () => {
    const state = rigged({
      hands: [['pink-drawTwo-a', ...F1], ['cyan-drawTwo-a', ...F2], F3],
      top: 'pink-5-a',
      effects: [{ kind: 'frozen', playerId: 'p2', turns: 2 }],
      settings: supernova(),
    });
    const played = act(state, { type: 'playCard', playerId: 'p1', cardId: 'pink-drawTwo-a' });
    expect(handOf(played, 'p2')).toHaveLength(6);
    expect(turnOf(played)).toMatchObject({ currentId: 'p3', drawPenalty: 0 });
    expect(effectsOf(played)).toEqual([{ kind: 'frozen', playerId: 'p2', turns: 1 }]);
    expect(turnOf(played).lastPlay?.notes).toEqual([{ kind: 'drew', playerId: 'p2', count: 2 }]);
  });

  it('quem está congelado não corta (RUC-3)', () => {
    const state = rigged({
      hands: [F1, ['pink-5-b', ...F2], F3],
      top: 'pink-5-a',
      effects: [{ kind: 'frozen', playerId: 'p2', turns: 2 }],
      settings: supernova({ jumpIn: true }),
    });
    expectError(state, { type: 'playCard', playerId: 'p2', cardId: 'pink-5-b' }, 'not-your-turn');
  });
});

describe('Supernova: compras para a mesa', () => {
  const meteor = (effects: readonly UnoEffect[] = []) =>
    act(
      rigged({
        hands: [['supernova-meteorShower-a', ...F1], F2, F3],
        top: 'pink-5-a',
        effects,
        settings: supernova(),
      }),
      { type: 'playCard', playerId: 'p1', cardId: 'supernova-meteorShower-a', color: 'yellow' },
    );

  it('a Chuva de Meteoros faz todos os outros comprarem 3, sem acúmulo', () => {
    const state = meteor();
    expect(handOf(state, 'p1')).toHaveLength(3);
    expect(handOf(state, 'p2')).toHaveLength(3 + METEOR_DRAW);
    expect(handOf(state, 'p3')).toHaveLength(3 + METEOR_DRAW);
    expect(turnOf(state)).toMatchObject({ currentId: 'p2', drawPenalty: 0, color: 'yellow' });
    expect(turnOf(state).lastPlay?.notes).toEqual([
      { kind: 'drew', playerId: 'p2', count: METEOR_DRAW },
      { kind: 'drew', playerId: 'p3', count: METEOR_DRAW },
    ]);
    expect(countCards(state)).toBe(DECK);
  });

  it('só o Escudo Orbital protege da Chuva, e só o dono dele', () => {
    const state = meteor([{ kind: 'shield', playerId: 'p3' }]);
    expect(handOf(state, 'p2')).toHaveLength(3 + METEOR_DRAW);
    expect(handOf(state, 'p3')).toHaveLength(3);
    expect(effectsOf(state)).toEqual([]);
    expect(turnOf(state).lastPlay?.notes).toEqual([
      { kind: 'drew', playerId: 'p2', count: METEOR_DRAW },
      { kind: 'shielded', playerId: 'p3' },
    ]);
  });

  it('o Imposto Solar completa até 4 as mãos menores dos outros; quem jogou não paga', () => {
    const state = act(
      rigged({
        hands: [
          ['supernova-solarTax-a', 'yellow-1-a'],
          ['purple-1-a', 'purple-2-a'],
          [...F3, 'purple-9-a', 'purple-9-b'],
        ],
        top: 'pink-5-a',
        settings: supernova(),
      }),
      { type: 'playCard', playerId: 'p1', cardId: 'supernova-solarTax-a', color: 'yellow' },
    );
    expect(handOf(state, 'p1')).toHaveLength(1);
    expect(handOf(state, 'p2')).toHaveLength(4);
    expect(handOf(state, 'p3')).toHaveLength(5);
    expect(turnOf(state).lastPlay?.notes).toEqual([{ kind: 'drew', playerId: 'p2', count: 2 }]);
  });
});

describe('Supernova: Dobro', () => {
  const pending = (drawPenalty: number) =>
    rigged({
      hands: [['supernova-doubler-a', ...F1], F2, F3],
      top: 'wildDrawFour-a',
      color: 'pink',
      drawPenalty,
      penaltyFrom: 'p3',
      settings: supernova(),
    });
  const double = {
    type: 'playCard',
    playerId: 'p1',
    cardId: 'supernova-doubler-a',
    color: 'cyan',
  } as const;

  it('só entra com um acúmulo pendente contra você', () => {
    const state = rigged({
      hands: [['supernova-doubler-a', ...F1], F2],
      top: 'pink-5-a',
      settings: supernova(),
    });
    expectError(state, double, 'card-not-playable');
  });

  it('dobra o acúmulo e passa para o próximo', () => {
    const state = act(pending(8), double);
    expect(turnOf(state)).toMatchObject({
      currentId: 'p2',
      drawPenalty: 16,
      penaltyFloor: 4,
      penaltyFrom: 'p1',
      color: 'cyan',
    });
  });

  it('o acúmulo dobrado não passa de 40', () => {
    expect(turnOf(act(pending(24), double)).drawPenalty).toBe(MAX_DRAW_PENALTY);
  });

  it('com Acumular desligada, o acúmulo espera o Dobro', () => {
    const state = act(
      rigged({
        hands: [['pink-drawTwo-a', ...F1], ['supernova-doubler-a', 'cyan-drawTwo-a', ...F2], F3],
        top: 'pink-5-a',
        settings: supernova({ stacking: false }),
      }),
      { type: 'playCard', playerId: 'p1', cardId: 'pink-drawTwo-a' },
    );
    expect(turnOf(state)).toMatchObject({ currentId: 'p2', drawPenalty: 2 });
    expectError(
      state,
      { type: 'playCard', playerId: 'p2', cardId: 'cyan-drawTwo-a' },
      'penalty-pending',
    );
    const doubled = act(state, { ...double, playerId: 'p2' });
    expect(turnOf(doubled)).toMatchObject({ currentId: 'p3', drawPenalty: 4 });
  });
});

describe('Supernova: Buraco Negro', () => {
  it('junta as mãos, embaralha e divide; as que sobram vão para depois de quem jogou', () => {
    const hands = [
      ['supernova-blackHole-a', 'yellow-1-a', 'yellow-2-a'],
      ['purple-1-a', 'purple-2-a', 'purple-3-a', 'purple-4-a'],
      ['cyan-1-a', 'cyan-2-a'],
    ];
    const state = act(rigged({ hands, top: 'pink-5-a', settings: supernova() }), {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'supernova-blackHole-a',
      color: 'cyan',
    });
    expect(handOf(state, 'p1')).toHaveLength(2);
    expect(handOf(state, 'p2')).toHaveLength(3);
    expect(handOf(state, 'p3')).toHaveLength(3);
    const pooled = ['p1', 'p2', 'p3'].flatMap((id) => handIds(state, id));
    const before = hands.flat().filter((id) => id !== 'supernova-blackHole-a');
    expect(pooled.toSorted()).toEqual(before.toSorted());
    expect(turnOf(state).lastPlay?.notes).toEqual([{ kind: 'blackHole' }]);
    expect(countCards(state)).toBe(DECK);
  });

  it('atravessa o Escudo Orbital, e depois todos precisam avisar "SUN!" de novo', () => {
    const state = rigged({
      hands: [['supernova-blackHole-a', 'yellow-1-a'], ['purple-1-a'], ['cyan-1-a']],
      top: 'pink-5-a',
      effects: [{ kind: 'shield', playerId: 'p2' }],
      settings: supernova(),
    });
    const called = act(state, { type: 'callLastCard', playerId: 'p1' });
    const mixed = act(called, {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'supernova-blackHole-a',
      color: 'cyan',
    });
    expect(mixed.players.map((p) => [p.hand.length, p.calledLastCard])).toEqual([
      [1, false],
      [1, false],
      [1, false],
    ]);
    expect(effectsOf(mixed)).toEqual([{ kind: 'shield', playerId: 'p2' }]);
    expect(turnOf(mixed).lastCardRisk).toBeNull();
    expectError(
      mixed,
      { type: 'catchLastCard', playerId: 'p3', targetId: 'p1' },
      'nothing-to-catch',
    );
  });

  it('o Eco não repete o Buraco Negro', () => {
    const state = rigged({
      hands: [['eclipse-echo-pink', ...F1], F2],
      top: 'supernova-blackHole-a',
      color: 'pink',
      settings: { ...supernova(), packs: { eclipse: true, supernova: true } },
    });
    expect(turnOf(state).topEffect).toBeNull();
    const played = act(state, { type: 'playCard', playerId: 'p1', cardId: 'eclipse-echo-pink' });
    expect(handIds(played, 'p1')).toEqual(F1);
    expect(handIds(played, 'p2')).toEqual(F2);
    expect(turnOf(played).lastPlay?.notes).toEqual([{ kind: 'echoed', cardKind: null }]);
  });
});

describe('Supernova: Erupção Solar', () => {
  it('leva junto os números da cor dela; ações e coringas ficam na mão', () => {
    const state = act(
      rigged({
        hands: [
          [
            'supernova-solarFlare-pink',
            'pink-1-a',
            'pink-2-a',
            'pink-skip-a',
            'wild-a',
            'cyan-3-a',
          ],
          F2,
        ],
        top: 'pink-5-a',
        settings: supernova(),
      }),
      { type: 'playCard', playerId: 'p1', cardId: 'supernova-solarFlare-pink' },
    );
    expect(handIds(state, 'p1')).toEqual(['pink-skip-a', 'wild-a', 'cyan-3-a']);
    expect(topId(state)).toBe('supernova-solarFlare-pink');
    expect(state.pile.discardPile.map((c) => c.id)).toEqual([
      'pink-5-a',
      'pink-1-a',
      'pink-2-a',
      'supernova-solarFlare-pink',
    ]);
    expect(turnOf(state).lastPlay?.cards.map((c) => c.id)).toEqual([
      'pink-1-a',
      'pink-2-a',
      'supernova-solarFlare-pink',
    ]);
  });

  it('leva a cor da própria Erupção, mesmo jogada sobre uma Erupção de outra cor', () => {
    const state = act(
      rigged({
        hands: [['supernova-solarFlare-pink', 'pink-1-a', 'cyan-1-a', ...F1], F2],
        top: 'supernova-solarFlare-cyan',
        settings: supernova(),
      }),
      { type: 'playCard', playerId: 'p1', cardId: 'supernova-solarFlare-pink' },
    );
    expect(handIds(state, 'p1')).toEqual(['cyan-1-a', ...F1]);
  });

  it('se a mão só tinha números da cor, quem jogou zera a mão e vence', () => {
    const state = act(
      rigged({
        hands: [['supernova-solarFlare-pink', 'pink-1-a', 'pink-2-a'], F2],
        top: 'pink-5-a',
        settings: supernova(),
      }),
      { type: 'playCard', playerId: 'p1', cardId: 'supernova-solarFlare-pink' },
    );
    expect(state.phase).toMatchObject({ kind: 'handOver', winnerId: 'p1' });
    expect(handOf(state, 'p1')).toEqual([]);
  });
});

describe('Supernova: Duelo', () => {
  const duel = (drawPile: readonly string[]) =>
    act(
      rigged({
        hands: [['supernova-duel-pink', ...F1], F2, F3],
        top: 'pink-5-a',
        drawPile,
        settings: supernova(),
      }),
      { type: 'playCard', playerId: 'p1', cardId: 'supernova-duel-pink', targetId: 'p2' },
    );

  it('cada um vira cartas do monte até sair um número; quem tirou o menor compra 5', () => {
    const state = duel(['cyan-skip-a', 'cyan-2-a', 'yellow-7-a']);
    expect(turnOf(state).lastPlay?.notes).toEqual([
      {
        kind: 'duel',
        flips: [
          { playerId: 'p1', cards: [card('cyan-skip-a'), card('cyan-2-a')] },
          { playerId: 'p2', cards: [card('yellow-7-a')] },
        ],
        loserId: 'p1',
      },
      { kind: 'drew', playerId: 'p1', count: DUEL_PENALTY },
    ]);
    expect(handOf(state, 'p1')).toHaveLength(3 + DUEL_PENALTY);
    expect(handOf(state, 'p2')).toHaveLength(3);
    expect(turnOf(state).currentId).toBe('p2');
    expect(countCards(state)).toBe(DECK);
  });

  it('as cartas viradas vão para baixo do descarte, sem efeito', () => {
    const state = duel(['cyan-skip-a', 'cyan-2-a', 'yellow-7-a']);
    expect(state.pile.discardPile.map((c) => c.id)).toEqual([
      'cyan-skip-a',
      'cyan-2-a',
      'yellow-7-a',
      'pink-5-a',
      'supernova-duel-pink',
    ]);
  });

  it('empate: ninguém compra', () => {
    const state = duel(['cyan-4-a', 'yellow-4-a']);
    expect(turnOf(state).lastPlay?.notes).toEqual([
      {
        kind: 'duel',
        flips: [
          { playerId: 'p1', cards: [card('cyan-4-a')] },
          { playerId: 'p2', cards: [card('yellow-4-a')] },
        ],
        loserId: null,
      },
    ]);
    expect(handOf(state, 'p1')).toHaveLength(3);
    expect(handOf(state, 'p2')).toHaveLength(3);
  });
});

describe('Supernova: Mão Aberta', () => {
  it('a mão do alvo fica à vista de todos durante uma volta, como está a cada momento', () => {
    const state = act(
      rigged({
        hands: [
          ['supernova-openHand-pink', ...F1],
          ['pink-1-b', ...F2],
          ['cyan-1-a', 'cyan-2-a'],
        ],
        top: 'pink-5-a',
        drawPile: ['pink-9-b'],
        settings: supernova(),
      }),
      { type: 'playCard', playerId: 'p1', cardId: 'supernova-openHand-pink', targetId: 'p3' },
    );
    expect(effectsOf(state)).toEqual([{ kind: 'openHand', playerId: 'p3', ownerId: 'p1' }]);
    expect(getUnoPlayerView(state, 'p2').phase).toMatchObject({
      revealedHands: [{ playerId: 'p3', cards: handOf(state, 'p3') }],
    });

    const p2 = act(state, { type: 'playCard', playerId: 'p2', cardId: 'pink-1-b' });
    const drew = act(p2, { type: 'drawCard', playerId: 'p3' });
    expect(handIds(drew, 'p3')).toEqual(['cyan-1-a', 'cyan-2-a', 'pink-9-b']);
    expect(getUnoPlayerView(drew, 'p1').phase).toMatchObject({
      revealedHands: [{ playerId: 'p3', cards: handOf(drew, 'p3') }],
    });

    const back = act(drew, { type: 'playCard', playerId: 'p3', cardId: 'pink-9-b' });
    expect(turnOf(back).currentId).toBe('p1');
    expect(effectsOf(back)).toEqual([]);
    expect(getUnoPlayerView(back, 'p2').phase).toMatchObject({ revealedHands: [] });
  });
});

describe('Supernova: última carta', () => {
  it('a Chuva como última carta acaba a mão, e os outros compram antes da contagem', () => {
    const state = act(
      rigged({
        hands: [['supernova-meteorShower-a'], F2, F3],
        top: 'pink-5-a',
        settings: supernova(),
      }),
      { type: 'playCard', playerId: 'p1', cardId: 'supernova-meteorShower-a', color: 'pink' },
    );
    expect(handOf(state, 'p2')).toHaveLength(3 + METEOR_DRAW);
    expect(handOf(state, 'p3')).toHaveLength(3 + METEOR_DRAW);
    const points = [...handOf(state, 'p2'), ...handOf(state, 'p3')].reduce(
      (sum, c) => sum + cardPoints(c),
      0,
    );
    expect(state.phase).toEqual({ kind: 'handOver', winnerId: 'p1', points, cometHolderId: null });
  });

  it('o +10 como última carta faz o próximo comprar 10 antes da contagem', () => {
    const state = act(
      rigged({ hands: [['supernova-drawTen-a'], F2, F3], top: 'pink-5-a', settings: supernova() }),
      { type: 'playCard', playerId: 'p1', cardId: 'supernova-drawTen-a', color: 'pink' },
    );
    expect(state.phase).toMatchObject({ kind: 'handOver', winnerId: 'p1' });
    expect(handOf(state, 'p2')).toHaveLength(13);
    expect(handOf(state, 'p3')).toHaveLength(3);
  });
});
