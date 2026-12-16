import { describe, expect, it } from 'vitest';
import { UNO_DECK_SIZE } from '../cards';
import { DEFAULT_UNO_SETTINGS, UNO_HAND_SIZE } from '../settings';
import {
  act,
  countCards,
  ctx,
  expectError,
  handOf,
  lobbyWith,
  rigged,
  startedGame,
  turnOf,
} from '../testing/fixtures';

describe('início da partida', () => {
  it('exige pelo menos 2 jogadores', () => {
    expectError(lobbyWith(1), { type: 'startGame' }, 'not-enough-players');
  });

  it('dá 7 cartas a cada um e vira uma carta numérica (RU-01, RU-02)', () => {
    const state = startedGame(4);
    const turn = turnOf(state);
    const top = state.pile.discardPile.at(-1)!;

    expect(state.players.every((p) => p.hand.length === UNO_HAND_SIZE)).toBe(true);
    expect(state.pile.discardPile).toHaveLength(1);
    expect(top.kind).toBe('number');
    expect(top.kind === 'number' && turn.color === top.color).toBe(true);
    expect(turn.direction).toBe(1);
    expect(turn.drawPenalty).toBe(0);
    expect(state.handNumber).toBe(1);
    expect(countCards(state)).toBe(UNO_DECK_SIZE);
  });

  it('sorteia quem começa a primeira mão (RU-03)', () => {
    const starters = new Set(
      [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => turnOf(startedGame(4, {}, ctx(0, seed))).currentId),
    );
    expect(starters.size).toBeGreaterThan(1);
  });

  it('com 10 jogadores, sobra monte para comprar', () => {
    const state = startedGame(10);
    expect(state.pile.drawPile.length).toBe(UNO_DECK_SIZE - 10 * UNO_HAND_SIZE - 1);
  });

  it('começa com o prazo da vez configurado', () => {
    const state = startedGame(2, { turnSeconds: 20 }, ctx(1000));
    expect(turnOf(state).deadline).toBe(21_000);
    expect(turnOf(startedGame(2, { turnSeconds: null })).deadline).toBeNull();
  });
});

describe('entrada de jogadores', () => {
  it('recusa nome repetido, vazio ou sala cheia', () => {
    const lobby = lobbyWith(2);
    expectError(lobby, { type: 'addPlayer', playerId: 'x', name: 'jogador 1' }, 'name-taken');
    expectError(lobby, { type: 'addPlayer', playerId: 'x', name: '   ' }, 'invalid-name');
    expectError(lobby, { type: 'addPlayer', playerId: 'p1', name: 'Outro' }, 'player-exists');
    expectError(lobbyWith(10), { type: 'addPlayer', playerId: 'x', name: 'X' }, 'room-full');
  });

  it('quem entra no meio assiste e recebe 7 cartas na próxima mão (RU-20)', () => {
    let state = rigged({ hands: [['pink-7-a'], ['cyan-1-a', 'cyan-2-a']], top: 'pink-5-a' });
    state = act(state, { type: 'addPlayer', playerId: 'novo', name: 'Novato' });
    expect(state.players.find((p) => p.id === 'novo')).toMatchObject({
      status: 'waiting',
      hand: [],
    });

    state = act(state, { type: 'playCard', playerId: 'p1', cardId: 'pink-7-a' });
    expect(state.phase.kind).toBe('handOver');
    state = act(state, { type: 'startNextHand' });
    expect(state.players.find((p) => p.id === 'novo')).toMatchObject({ status: 'active' });
    expect(handOf(state, 'novo')).toHaveLength(UNO_HAND_SIZE);
  });
});

describe('configurações', () => {
  it('aceita valores dentro dos limites', () => {
    const settings = { ...DEFAULT_UNO_SETTINGS, targetScore: 150, turnSeconds: null };
    expect(act(lobbyWith(2), { type: 'updateSettings', settings }).settings).toEqual(settings);
  });

  it('recusa meta fora do passo de 50, fora dos limites ou prazo inválido', () => {
    const lobby = lobbyWith(2);
    for (const settings of [
      { ...DEFAULT_UNO_SETTINGS, targetScore: 125 },
      { ...DEFAULT_UNO_SETTINGS, targetScore: 1050 },
      { ...DEFAULT_UNO_SETTINGS, turnSeconds: 5 },
      { ...DEFAULT_UNO_SETTINGS, turnSeconds: 12.5 },
    ]) {
      expectError(lobby, { type: 'updateSettings', settings }, 'invalid-settings');
    }
  });

  it('só muda no lobby', () => {
    expectError(
      startedGame(2),
      { type: 'updateSettings', settings: DEFAULT_UNO_SETTINGS },
      'wrong-phase',
    );
  });

  it('vem com Acumular e Comprar até poder ligadas e as outras regras da casa desligadas (U0)', () => {
    expect(DEFAULT_UNO_SETTINGS.houseRules).toEqual({
      stacking: true,
      drawUntilPlayable: true,
      jumpIn: false,
      sevenZero: false,
      wildDrawFourChallenge: false,
      mirror: false,
      drawSequence: false,
    });
  });
});

describe('volta ao lobby', () => {
  it('zera pontos e mãos, mantendo os jogadores', () => {
    const state = act(startedGame(3), { type: 'resetToLobby' });
    expect(state.phase.kind).toBe('lobby');
    expect(state.players).toHaveLength(3);
    expect(state.players.every((p) => p.hand.length === 0 && p.score === 0)).toBe(true);
    expect(countCards(state)).toBe(0);
  });
});
