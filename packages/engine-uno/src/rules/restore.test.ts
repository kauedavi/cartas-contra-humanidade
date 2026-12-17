import { createSeededRandom } from '@cah/game-kit';
import { describe, expect, it } from 'vitest';
import { UNO_COLORS } from '../cards';
import { UNO_DECK_SIZE, UNO_MAX_DECK_SIZE } from '../packs';
import type { UnoGameState, UnoTurn } from '../state';
import { getUnoPlayerView } from '../views';
import { restoreUnoGame } from './restore';
import {
  ALL_PACKS,
  act,
  countCards,
  handIds,
  handOf,
  lobbyWith,
  rigged,
  turnOf,
} from '../testing/fixtures';

const random = () => createSeededRandom(3);

/** Mão em andamento com 3 jogadores; é a vez do p2, com sentido anti-horário e acúmulo de 2. */
const inProgress = () =>
  rigged({
    hands: [
      ['pink-1-a', 'cyan-2-a', 'yellow-3-a'],
      ['purple-4-a', 'pink-drawTwo-b'],
      ['cyan-9-a', 'cyan-8-a', 'wild-a', 'yellow-7-b'],
    ],
    top: 'pink-drawTwo-a',
    current: 'p2',
    direction: -1,
    drawPenalty: 2,
  });

/** p1 assume a sala com a visão dele. */
const restoredByP1 = () => restoreUnoGame(getUnoPlayerView(inProgress(), 'p1'), random());

describe('migração de anfitrião no SUN (seção 4.4)', () => {
  it('remonta a mão pausada: topo, cor, sentido, vez, acúmulo e pontos', () => {
    const state = restoredByP1();
    expect(state.phase).toMatchObject({
      kind: 'waitingForPlayers',
      paused: { currentId: 'p2', direction: -1, color: 'pink', drawPenalty: 2, deadline: null },
    });
    expect(state.pile.discardPile.map((c) => c.id)).toEqual(['pink-drawTwo-a']);
    expect(handIds(state, 'p1')).toEqual(['pink-1-a', 'cyan-2-a', 'yellow-3-a']);
    expect(state.players.map((p) => p.connected)).toEqual([true, false, false]);
    expect(countCards(state)).toBe(UNO_DECK_SIZE);
  });

  it('a última jogada continua conhecida, mas só com o topo (o descarte antigo se perde)', () => {
    const state = rigged({
      hands: [
        ['pink-9-a', 'pink-9-b', 'cyan-1-a'],
        ['yellow-1-a', 'yellow-2-a'],
      ],
      top: 'pink-5-a',
      settings: { houseRules: { mirror: true } },
    });
    const played = act(state, {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'pink-9-a',
      chainIds: ['pink-9-b'],
    });
    const restored = restoreUnoGame(getUnoPlayerView(played, 'p2'), random());
    expect(restored.phase).toMatchObject({
      paused: { lastPlay: { playedBy: 'p1', cards: [{ id: 'pink-9-b' }] } },
    });
    expect(countCards(restored)).toBe(UNO_DECK_SIZE);
  });

  it('quem não voltou fica com a mesma quantidade de cartas que tinha', () => {
    const state = restoredByP1();
    expect(handOf(state, 'p2')).toHaveLength(2);
    expect(handOf(state, 'p3')).toHaveLength(4);
  });

  it('quem volta recupera a mão verdadeira e a vez recomeça com prazo novo', () => {
    const returned = act(restoredByP1(), {
      type: 'restoreHand',
      playerId: 'p2',
      cardIds: ['purple-4-a', 'pink-drawTwo-b'],
    });
    expect(handIds(returned, 'p2')).toEqual(['purple-4-a', 'pink-drawTwo-b']);
    expect(countCards(returned)).toBe(UNO_DECK_SIZE);

    const resumed = act(returned, { type: 'setConnected', playerId: 'p2', connected: true });
    expect(turnOf(resumed)).toMatchObject({ currentId: 'p2', drawPenalty: 2, deadline: 30_000 });
  });

  it('recusa mão inventada: cartas de outro jogador e cartas a mais', () => {
    // p2 diz ter a mão do p1 (que o anfitrião conhece) e mais cartas do que tinha.
    const state = act(restoredByP1(), {
      type: 'restoreHand',
      playerId: 'p2',
      cardIds: ['pink-1-a', 'cyan-2-a', 'cyan-9-a', 'cyan-8-a', 'wild-a'],
    });
    const hand = handIds(state, 'p2');
    expect(hand).toHaveLength(2);
    expect(hand).not.toContain('pink-1-a');
    expect(hand).not.toContain('cyan-2-a');
    expect(handIds(state, 'p1')).toEqual(['pink-1-a', 'cyan-2-a', 'yellow-3-a']);
    expect(countCards(state)).toBe(UNO_DECK_SIZE);
  });

  it('recupera até a carta que caiu na mão provisória de quem ainda não voltou', () => {
    const state = restoredByP1();
    const [taken] = handIds(state, 'p3');
    expect(state.placeholderHands).toEqual(['p2', 'p3']);

    const returned = act(state, { type: 'restoreHand', playerId: 'p2', cardIds: [taken!] });
    expect(handIds(returned, 'p2')[0]).toBe(taken);
    expect(handIds(returned, 'p3')).not.toContain(taken);
    // A mão provisória do p3 ganha outra carta do monte no lugar e continua do mesmo tamanho.
    expect(handOf(returned, 'p3')).toHaveLength(4);
    expect(returned.placeholderHands).toEqual(['p3']);
    expect(countCards(returned)).toBe(UNO_DECK_SIZE);
  });

  it('a mão só é recuperada uma vez (depois disso, ela é de verdade)', () => {
    const returned = act(restoredByP1(), {
      type: 'restoreHand',
      playerId: 'p2',
      cardIds: ['purple-4-a', 'pink-drawTwo-b'],
    });
    const again = act(returned, {
      type: 'restoreHand',
      playerId: 'p2',
      cardIds: ['cyan-9-a', 'wild-a'],
    });
    expect(again).toBe(returned);
  });

  it('mão menor que a verdadeira é completada com cartas do monte', () => {
    const state = act(restoredByP1(), {
      type: 'restoreHand',
      playerId: 'p3',
      cardIds: ['cyan-9-a'],
    });
    expect(handIds(state, 'p3')[0]).toBe('cyan-9-a');
    expect(handOf(state, 'p3')).toHaveLength(4);
  });

  it('partida encerrada ou no lobby volta ao lobby, com pontos zerados', () => {
    const lobby = restoreUnoGame(getUnoPlayerView(lobbyWith(3), 'p1'), random());
    expect(lobby.phase.kind).toBe('lobby');
    expect(lobby.players.map((p) => p.connected)).toEqual([true, false, false]);

    const finished = act(
      rigged({
        hands: [['pink-1-b'], ['cyan-1-a']],
        top: 'pink-5-a',
        settings: { scoring: 'singleHand' },
      }),
      { type: 'playCard', playerId: 'p1', cardId: 'pink-1-b' },
    );
    const state = restoreUnoGame(getUnoPlayerView(finished, 'p2'), random());
    expect(state.phase.kind).toBe('lobby');
    expect(state.players.every((p) => p.score === 0 && p.hand.length === 0)).toBe(true);
  });

  it('no fim de uma mão, a próxima começa quando a turma voltar, pelo jogador depois do vencedor', () => {
    const over = act(
      rigged({ hands: [['pink-1-b'], ['cyan-1-a'], ['yellow-1-a']], top: 'pink-5-a' }),
      { type: 'playCard', playerId: 'p1', cardId: 'pink-1-b' },
    );
    expect(over.phase.kind).toBe('handOver');
    const restored = restoreUnoGame(getUnoPlayerView(over, 'p3'), random());
    expect(restored.phase).toEqual({ kind: 'waitingForPlayers', paused: null });
    // p1 zerou e somou o 1 ciano e o 1 amarelo que sobraram com os outros.
    expect(restored.players.find((p) => p.id === 'p1')?.score).toBe(2);

    const state = act(restored, { type: 'setConnected', playerId: 'p1', connected: true });
    expect(state.handNumber).toBe(2);
    expect(turnOf(state).currentId).toBe('p3');
  });
});

describe('migração com os pacotes (seção 2.7.5)', () => {
  /** Apagão de p3 (cor amarela), p3 congelado, Cometa em p1 e p1 espiando p2 pelo Telescópio. */
  const withPacks = () =>
    rigged({
      hands: [
        ['pink-1-a', 'cyan-2-a', 'yellow-3-a'],
        ['purple-4-a', 'pink-drawTwo-b'],
        ['cyan-9-a', 'cyan-8-a', 'wild-a'],
      ],
      top: 'orbit-solarBlackout-a',
      color: 'yellow',
      current: 'p2',
      effects: [
        { kind: 'blackout', ownerId: 'p3' },
        { kind: 'frozen', playerId: 'p3', turns: 2 },
        { kind: 'comet', playerId: 'p1' },
        { kind: 'peek', viewerId: 'p1', playerId: 'p2', until: 5000 },
        { kind: 'constellation', playerId: 'p2', color: 'cyan', progress: 1, isAwaiting: false },
      ],
      settings: { packs: ALL_PACKS },
    });
  const pausedOf = (state: UnoGameState): UnoTurn => {
    const { phase } = state;
    if (phase.kind !== 'waitingForPlayers' || !phase.paused) throw new Error('sem mão pausada');
    return phase.paused;
  };

  it('remonta os efeitos da mesa e o baralho com os pacotes; o Telescópio, que tem tempo, se perde', () => {
    const state = restoreUnoGame(getUnoPlayerView(withPacks(), 'p1'), random());
    expect(pausedOf(state).effects).toEqual([
      { kind: 'blackout', ownerId: 'p3' },
      { kind: 'frozen', playerId: 'p3', turns: 2 },
      { kind: 'comet', playerId: 'p1' },
      // A vez recomeça com p2: a Constelação dele passa a contar essa vez.
      { kind: 'constellation', playerId: 'p2', color: 'cyan', progress: 1, isAwaiting: true },
    ]);
    expect(countCards(state)).toBe(UNO_MAX_DECK_SIZE);
  });

  it('a cor escondida pelo Apagão continua a mesma se quem assumiu a conhecia; senão, é sorteada', () => {
    const byOwner = restoreUnoGame(getUnoPlayerView(withPacks(), 'p3'), random());
    expect(pausedOf(byOwner).color).toBe('yellow');
    const byOther = restoreUnoGame(getUnoPlayerView(withPacks(), 'p1'), random());
    expect(UNO_COLORS).toContain(pausedOf(byOther).color);
  });
});
