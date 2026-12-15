import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, HAND_SIZE } from '../settings';
import { createGame } from '../state';
import {
  TEST_DECK,
  act,
  currentRound,
  expectError,
  lobbyWith,
  startedGame,
} from '../testing/fixtures';

describe('entrada de jogadores', () => {
  const empty = createGame([TEST_DECK]);

  it('adiciona o jogador ativo no lobby, com nome sem espaços extras', () => {
    const state = act(empty, { type: 'addPlayer', playerId: 'a', name: '  Zé   da  Silva ' });
    expect(state.players).toEqual([
      {
        id: 'a',
        name: 'Zé da Silva',
        score: 0,
        hand: [],
        status: 'active',
        connected: true,
        lastHandSwapRound: null,
      },
    ]);
  });

  it.each(['', '   ', 'x'.repeat(21)])('recusa nome inválido: "%s"', (name) => {
    expectError(empty, { type: 'addPlayer', playerId: 'a', name }, 'invalid-name');
  });

  it('recusa nome repetido (sem diferenciar maiúsculas) e id repetido', () => {
    const state = act(empty, { type: 'addPlayer', playerId: 'a', name: 'Ana' });
    expectError(state, { type: 'addPlayer', playerId: 'b', name: 'ANA' }, 'name-taken');
    expectError(state, { type: 'addPlayer', playerId: 'a', name: 'Bia' }, 'player-exists');
  });

  it('recusa o 11º jogador', () => {
    expectError(lobbyWith(10), { type: 'addPlayer', playerId: 'x', name: 'Extra' }, 'room-full');
  });
});

describe('configurações', () => {
  it('o anfitrião altera as configurações no lobby', () => {
    const settings = { ...DEFAULT_SETTINGS, pointsToWin: 10, playTimeLimitSec: null };
    expect(act(lobbyWith(3), { type: 'updateSettings', settings }).settings).toEqual(settings);
  });

  it.each([
    ['meta zero', { pointsToWin: 0 }],
    ['meta quebrada', { pointsToWin: 2.5 }],
    ['tempo curto demais', { playTimeLimitSec: 5 }],
    ['tempo longo demais', { judgeTimeLimitSec: 999 }],
  ])('recusa configuração inválida: %s', (_, change) => {
    const settings = { ...DEFAULT_SETTINGS, ...change };
    expectError(lobbyWith(3), { type: 'updateSettings', settings }, 'invalid-settings');
  });

  it('não permite mudar configurações durante a partida', () => {
    expectError(
      startedGame(3),
      { type: 'updateSettings', settings: DEFAULT_SETTINGS },
      'wrong-phase',
    );
  });
});

describe('início da partida', () => {
  it('exige pelo menos 3 jogadores', () => {
    expectError(lobbyWith(2), { type: 'startGame' }, 'not-enough-players');
  });

  it(`dá ${HAND_SIZE} cartas a cada um e começa a rodada 1 com um Czar`, () => {
    const state = startedGame(4);
    const round = currentRound(state);

    expect(state.phase.kind).toBe('playing');
    expect(round.number).toBe(1);
    expect(state.players.every((p) => p.hand.length === HAND_SIZE)).toBe(true);
    expect(round.participants).toHaveLength(3);
    expect(round.participants).not.toContain(round.czarId!);
  });

  it('não começa duas vezes', () => {
    expectError(startedGame(3), { type: 'startGame' }, 'wrong-phase');
  });

  it('o prazo de jogada segue a configuração', () => {
    const state = act(lobbyWith(3, { playTimeLimitSec: 30 }), { type: 'startGame' });
    expect(state.phase).toMatchObject({ deadline: 30_000 });
  });

  it('sem limite de tempo, não há prazo', () => {
    const state = act(lobbyWith(3, { playTimeLimitSec: null }), { type: 'startGame' });
    expect(state.phase).toMatchObject({ deadline: null });
  });
});

describe('voltar ao lobby', () => {
  it('zera pontos e mãos, mas mantém jogadores e configurações', () => {
    const state = act(startedGame(3, { pointsToWin: 5 }), { type: 'resetToLobby' });
    expect(state.phase).toEqual({ kind: 'lobby' });
    expect(state.settings.pointsToWin).toBe(5);
    expect(state.players).toHaveLength(3);
    expect(state.players.every((p) => p.hand.length === 0 && p.score === 0)).toBe(true);
  });
});
