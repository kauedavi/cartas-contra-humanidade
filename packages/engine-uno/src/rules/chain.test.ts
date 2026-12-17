import { describe, expect, it } from 'vitest';
import { UNO_DECK_SIZE } from '../packs';
import { canPlayCard, type StackRule } from '../playable';
import { CHALLENGE_FAIL_PENALTY } from '../settings';
import {
  act,
  card,
  countCards,
  expectError,
  handIds,
  handOf,
  playContext,
  rigged,
  topId,
  turnOf,
  type SettingsOverrides,
} from '../testing/fixtures';
import { getUnoPlayerView } from '../views';

const mirror = (rules: SettingsOverrides['houseRules'] = {}) => ({
  houseRules: { mirror: true, drawUntilPlayable: false, ...rules },
});
const sequence = (rules: SettingsOverrides['houseRules'] = {}) => ({
  houseRules: { drawSequence: true, drawUntilPlayable: false, ...rules },
});

/** Quatro jogadores; p1 tem pares idênticos (e outras cartas) sobre um 5 rosa. */
const table = (settings: SettingsOverrides, players = 4) =>
  rigged({
    hands: [
      [
        'pink-9-a',
        'pink-9-b',
        'pink-skip-a',
        'pink-skip-b',
        'pink-reverse-a',
        'pink-reverse-b',
        'pink-drawTwo-a',
        'pink-drawTwo-b',
        'cyan-drawTwo-a',
        'wildDrawFour-a',
        'yellow-3-a',
      ],
      ['yellow-1-a', 'yellow-2-a'],
      ['purple-4-a', 'purple-6-a'],
      ['cyan-4-a', 'cyan-6-a'],
    ].slice(0, players),
    top: 'pink-5-a',
    settings,
  });

const play = (cardId: string, chainIds: string[], extra = {}) =>
  ({ type: 'playCard', playerId: 'p1', cardId, chainIds, ...extra }) as const;

describe('Espelho (RUC-6)', () => {
  it('descarta as cartas idênticas juntas, numa jogada só', () => {
    const state = act(table(mirror()), play('pink-9-a', ['pink-9-b']));
    expect(topId(state)).toBe('pink-9-b');
    expect(handIds(state, 'p1')).not.toContain('pink-9-a');
    expect(handIds(state, 'p1')).not.toContain('pink-9-b');
    expect(turnOf(state)).toMatchObject({ currentId: 'p2', color: 'pink' });
    expect(turnOf(state).lastPlay?.cards.map((c) => c.id)).toEqual(['pink-9-a', 'pink-9-b']);
    expect(countCards(state)).toBe(UNO_DECK_SIZE);
  });

  it('desligada, recusa cartas junto', () => {
    expectError(table({}), play('pink-9-a', ['pink-9-b']), 'chain-not-allowed');
  });

  it('junta carta da mesma cor, com o efeito dela', () => {
    const state = act(table(mirror()), play('pink-9-a', ['pink-skip-a']));
    expect(topId(state)).toBe('pink-skip-a');
    expect(turnOf(state)).toMatchObject({ currentId: 'p3', color: 'pink' });
  });

  it('junta o mesmo número de outra cor, e a cor passa a ser a da última carta', () => {
    const state = rigged({
      hands: [['pink-9-a', 'cyan-9-a', 'cyan-2-a', 'yellow-1-a'], ['yellow-2-a']],
      top: 'pink-5-a',
      settings: mirror(),
    });
    const played = act(state, play('pink-9-a', ['cyan-9-a', 'cyan-2-a']));
    expect(handIds(played, 'p1')).toEqual(['yellow-1-a']);
    expect(turnOf(played)).toMatchObject({ currentId: 'p2', color: 'cyan' });
  });

  it('junta o mesmo símbolo de outra cor', () => {
    const state = act(table(mirror()), play('pink-drawTwo-a', ['cyan-drawTwo-a']));
    expect(turnOf(state)).toMatchObject({ currentId: 'p2', drawPenalty: 4, color: 'cyan' });
  });

  it('recusa carta sem cor, número ou símbolo em comum com a anterior', () => {
    expectError(table(mirror()), play('pink-9-a', ['yellow-3-a']), 'chain-not-allowed');
    expectError(
      table(mirror()),
      play('pink-9-a', ['pink-skip-a', 'yellow-3-a']),
      'chain-not-allowed',
    );
  });

  it('coringas não entram na jogada', () => {
    expectError(table(mirror()), play('pink-drawTwo-a', ['wildDrawFour-a']), 'chain-not-allowed');
  });

  it('recusa carta repetida ou de fora da mão', () => {
    expectError(table(mirror()), play('pink-9-a', ['pink-9-a']), 'card-not-in-hand');
    expectError(table(mirror()), play('pink-9-a', ['yellow-1-a']), 'card-not-in-hand');
  });

  it('dois Pular pulam dois jogadores', () => {
    const state = act(table(mirror()), play('pink-skip-a', ['pink-skip-b']));
    expect(turnOf(state).currentId).toBe('p4');
  });

  it('pular todos os outros devolve a vez a quem jogou, sem dar a volta', () => {
    const state = act(table(mirror(), 3), play('pink-skip-a', ['pink-skip-b']));
    expect(turnOf(state).currentId).toBe('p1');
  });

  it('dois Inverter mantêm o sentido', () => {
    const state = act(table(mirror()), play('pink-reverse-a', ['pink-reverse-b']));
    expect(turnOf(state)).toMatchObject({ currentId: 'p2', direction: 1 });
  });

  it('com 2 jogadores, dois Inverter (que valem Pular) devolvem a vez a quem jogou', () => {
    const state = act(table(mirror(), 2), play('pink-reverse-a', ['pink-reverse-b']));
    expect(turnOf(state).currentId).toBe('p1');
  });

  it('dois +2 iguais somam 4', () => {
    const state = act(table(mirror()), play('pink-drawTwo-a', ['pink-drawTwo-b']));
    expect(turnOf(state)).toMatchObject({ currentId: 'p2', drawPenalty: 4 });
  });

  it('sem acúmulo, o próximo compra o total na hora e perde a vez', () => {
    const settings = mirror({ stacking: false });
    const state = act(table(settings), play('pink-drawTwo-a', ['pink-drawTwo-b']));
    expect(handOf(state, 'p2')).toHaveLength(2 + 4);
    expect(turnOf(state)).toMatchObject({ currentId: 'p3', drawPenalty: 0 });
  });

  it('dois 7 com a regra 7 e 0 trocam de mão uma vez só', () => {
    const state = rigged({
      hands: [
        ['pink-7-a', 'pink-7-b', 'cyan-1-a'],
        ['yellow-1-a', 'yellow-2-a'],
      ],
      top: 'pink-5-a',
      settings: mirror({ sevenZero: true }),
    });
    const played = act(state, play('pink-7-a', ['pink-7-b'], { targetId: 'p2' }));
    expect(handIds(played, 'p1')).toEqual(['yellow-1-a', 'yellow-2-a']);
    expect(handIds(played, 'p2')).toEqual(['cyan-1-a']);
  });

  it('depois de comprar, a carta comprada vai sozinha', () => {
    const state = rigged({
      hands: [['cyan-1-a', 'pink-9-b'], ['yellow-1-a']],
      top: 'pink-5-a',
      drawPile: ['pink-9-a'],
      settings: mirror(),
    });
    const drawn = act(state, { type: 'drawCard', playerId: 'p1' });
    expectError(drawn, play('pink-9-a', ['pink-9-b']), 'only-drawn-card');
  });

  it('ficar com 1 carta sem avisar abre o "Pegou!"', () => {
    const state = rigged({
      hands: [['pink-9-a', 'pink-9-b', 'cyan-1-a'], ['yellow-1-a']],
      top: 'pink-5-a',
      settings: mirror(),
    });
    const played = act(state, play('pink-9-a', ['pink-9-b']));
    expect(turnOf(played).lastCardRisk).toBe('p1');
  });

  describe('"SUN!" antes de uma jogada com várias cartas', () => {
    const three = (settings: SettingsOverrides) =>
      rigged({
        hands: [['pink-9-a', 'pink-9-b', 'cyan-1-a'], ['yellow-1-a']],
        top: 'pink-5-a',
        settings,
      });

    it('vale gritar com 3 cartas na própria vez e a jogada que deixa 1 carta fica protegida', () => {
      const called = act(three(mirror()), { type: 'callLastCard', playerId: 'p1' });
      const played = act(called, play('pink-9-a', ['pink-9-b']));
      expect(turnOf(played).lastCardRisk).toBeNull();
      expect(played.players[0]?.calledLastCard).toBe(true);
    });

    it('se a jogada não deixar 1 carta, o grito não fica guardado', () => {
      const called = act(three(mirror()), { type: 'callLastCard', playerId: 'p1' });
      const played = act(called, play('pink-9-a', []));
      expect(played.players[0]?.calledLastCard).toBe(false);
    });

    it('sem Espelho nem Sequência, com 3 cartas ainda é cedo', () => {
      expectError(three({}), { type: 'callLastCard', playerId: 'p1' }, 'cannot-call-yet');
    });
  });

  describe('cartas diferentes na mesma jogada: cada efeito conta', () => {
    it('Pular e +2: pula um e o seguinte recebe as compras', () => {
      const state = act(table(mirror()), play('pink-skip-a', ['pink-drawTwo-a']));
      expect(turnOf(state)).toMatchObject({ currentId: 'p3', drawPenalty: 2 });
    });

    it('sem acúmulo, quem recebe as compras compra na hora e perde a vez', () => {
      const state = act(
        table(mirror({ stacking: false })),
        play('pink-skip-a', ['pink-drawTwo-a']),
      );
      expect(handOf(state, 'p3')).toHaveLength(2 + 2);
      expect(turnOf(state)).toMatchObject({ currentId: 'p4', drawPenalty: 0 });
    });

    it('Inverter e +2: as compras vão para quem vem no sentido novo', () => {
      const state = act(table(mirror()), play('pink-reverse-a', ['pink-drawTwo-a']));
      expect(turnOf(state)).toMatchObject({ currentId: 'p4', direction: -1, drawPenalty: 2 });
    });

    it('pulando todos os outros, as compras ficam com o último pulado, nunca com quem jogou', () => {
      const state = act(table(mirror(), 3), play('pink-skip-a', ['pink-skip-b', 'pink-drawTwo-a']));
      expect(turnOf(state)).toMatchObject({ currentId: 'p3', drawPenalty: 2 });
    });

    it('o 7 no meio da jogada também troca as mãos', () => {
      const state = rigged({
        hands: [
          ['pink-9-a', 'pink-7-a', 'cyan-1-a'],
          ['yellow-1-a', 'yellow-2-a'],
        ],
        top: 'pink-5-a',
        settings: mirror({ sevenZero: true }),
      });
      expectError(state, play('pink-9-a', ['pink-7-a']), 'target-required');
      const played = act(state, play('pink-9-a', ['pink-7-a'], { targetId: 'p2' }));
      expect(handIds(played, 'p1')).toEqual(['yellow-1-a', 'yellow-2-a']);
      expect(handIds(played, 'p2')).toEqual(['cyan-1-a']);
    });

    it('com 7 e 0 na mesma jogada, vale a última carta que troca', () => {
      const state = rigged({
        hands: [['pink-7-a', 'pink-0-a', 'cyan-1-a'], ['yellow-1-a', 'yellow-2-a'], ['purple-1-a']],
        top: 'pink-5-a',
        settings: mirror({ sevenZero: true }),
      });
      const withTarget = play('pink-7-a', ['pink-0-a'], { targetId: 'p2' });
      expectError(state, withTarget, 'target-not-allowed');
      const played = act(state, play('pink-7-a', ['pink-0-a']));
      // O 0 passa as mãos no sentido do jogo: cada um recebe a mão de quem vem antes.
      expect(handIds(played, 'p1')).toEqual(['purple-1-a']);
      expect(handIds(played, 'p2')).toEqual(['cyan-1-a']);
      expect(handIds(played, 'p3')).toEqual(['yellow-1-a', 'yellow-2-a']);
    });
  });

  it('zerar a mão com a jogada termina a mão e o próximo compra o total', () => {
    const state = rigged({
      hands: [['pink-drawTwo-a', 'pink-drawTwo-b'], ['yellow-1-a']],
      top: 'pink-5-a',
      settings: mirror(),
    });
    const played = act(state, play('pink-drawTwo-a', ['pink-drawTwo-b']));
    expect(played.phase).toMatchObject({ winnerId: 'p1' });
    expect(handOf(played, 'p2')).toHaveLength(1 + 4);
  });
});

describe('Sequência (RUC-7)', () => {
  it('junta +2 e +4 de qualquer cor e soma tudo; a cor é a escolhida no último +4', () => {
    const state = act(
      table(sequence()),
      play('pink-drawTwo-a', ['cyan-drawTwo-a', 'wildDrawFour-a'], { color: 'yellow' }),
    );
    expect(turnOf(state)).toMatchObject({ currentId: 'p2', drawPenalty: 8, color: 'yellow' });
  });

  it('terminando num +2, a cor é a dele', () => {
    const state = act(table(sequence()), play('pink-drawTwo-a', ['cyan-drawTwo-a']));
    expect(turnOf(state)).toMatchObject({ drawPenalty: 4, color: 'cyan' });
  });

  it('o coringa no meio da jogada não escolhe cor; a cor vai só com a última carta', () => {
    expectError(
      table(sequence()),
      play('wildDrawFour-a', ['pink-drawTwo-a'], { color: 'yellow' }),
      'color-not-allowed',
    );
    const state = act(table(sequence()), play('wildDrawFour-a', ['pink-drawTwo-a']));
    expect(turnOf(state)).toMatchObject({ drawPenalty: 6, color: 'pink' });
  });

  it('não junta cartas que não são +2/+4', () => {
    expectError(table(sequence()), play('pink-drawTwo-a', ['pink-9-a']), 'chain-not-allowed');
  });

  it('só com o Espelho, o +4 não vai junto com o +2', () => {
    expectError(table(mirror()), play('pink-drawTwo-a', ['wildDrawFour-a']), 'chain-not-allowed');
  });

  it('com Acumular, deixa responder um +4 com +2', () => {
    const state = rigged({
      hands: [['yellow-1-a'], ['cyan-drawTwo-a', 'purple-1-a']],
      top: 'wildDrawFour-a',
      color: 'pink',
      current: 'p2',
      drawPenalty: 4,
      settings: sequence(),
    });
    const answered = act(state, { type: 'playCard', playerId: 'p2', cardId: 'cyan-drawTwo-a' });
    expect(turnOf(answered)).toMatchObject({ currentId: 'p1', drawPenalty: 6, color: 'cyan' });
  });

  it('sem a Sequência, +2 sobre +4 continua proibido', () => {
    const state = rigged({
      hands: [['yellow-1-a'], ['cyan-drawTwo-a', 'purple-1-a']],
      top: 'wildDrawFour-a',
      color: 'pink',
      current: 'p2',
      drawPenalty: 4,
    });
    expectError(
      state,
      { type: 'playCard', playerId: 'p2', cardId: 'cyan-drawTwo-a' },
      'penalty-pending',
    );
  });

  it('a regra de descarte com acúmulo: desligado, clássico e misturado', () => {
    const drawFour = card('wildDrawFour-a');
    const drawTwo = card('cyan-drawTwo-a');
    const withStack = (stack: StackRule) =>
      playContext(drawFour, 'pink', { drawPenalty: 4, stack });
    expect(canPlayCard(drawTwo, withStack('off'))).toBe(false);
    expect(canPlayCard(drawTwo, withStack('classic'))).toBe(false);
    expect(canPlayCard(drawTwo, withStack('mixed'))).toBe(true);
    expect(canPlayCard(card('pink-9-a'), withStack('mixed'))).toBe(false);
  });

  describe('com o Desafio do +4 (RUC-5)', () => {
    const challenged = (hand: string[]) =>
      act(
        rigged({
          hands: [hand, ['yellow-1-a', 'yellow-2-a']],
          top: 'cyan-5-a',
          settings: sequence({ wildDrawFourChallenge: true }),
        }),
        play('cyan-drawTwo-a', ['wildDrawFour-a'], { color: 'pink' }),
      );

    it('o +4 confere a cor que valia logo antes dele: legal, o desafiante paga mais 2', () => {
      const state = challenged(['cyan-drawTwo-a', 'wildDrawFour-a', 'pink-1-a']);
      expect(getUnoPlayerView(state, 'p2').phase).toMatchObject({ drawFourBy: 'p1' });
      const result = act(state, { type: 'challengeDrawFour', playerId: 'p2' });
      expect(handOf(result, 'p2')).toHaveLength(2 + 6 + CHALLENGE_FAIL_PENALTY);
    });

    it('ilegal (ainda tinha ciano): quem jogou compra 4', () => {
      const state = challenged(['cyan-drawTwo-a', 'wildDrawFour-a', 'cyan-1-a', 'pink-1-a']);
      const result = act(state, { type: 'challengeDrawFour', playerId: 'p2' });
      expect(handOf(result, 'p1')).toHaveLength(2 + 4);
      expect(turnOf(result)).toMatchObject({ currentId: 'p2', drawPenalty: 0 });
    });
  });
});

describe('última jogada na visão', () => {
  it('mostra quem jogou e as cartas; no começo da mão, nada', () => {
    const start = table(mirror());
    expect(getUnoPlayerView(start, 'p2').phase).toMatchObject({ lastPlay: null });
    const state = act(start, play('pink-9-a', ['pink-9-b']));
    expect(getUnoPlayerView(state, 'p3').phase).toMatchObject({
      lastPlay: { playedBy: 'p1', cards: [{ id: 'pink-9-a' }, { id: 'pink-9-b' }] },
    });
  });

  it('continua lá depois de uma compra', () => {
    const state = act(table(mirror()), play('pink-9-a', []));
    const drew = act(state, { type: 'drawCard', playerId: 'p2' });
    expect(getUnoPlayerView(drew, 'p1').phase).toMatchObject({ lastPlay: { playedBy: 'p1' } });
  });
});
