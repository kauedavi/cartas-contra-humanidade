import { describe, expect, it } from 'vitest';
import {
  act,
  ctx,
  currentRound,
  expectError,
  handOf,
  lobbyWith,
  playAll,
  startedGame,
} from '../testing/fixtures';

const PLAY_LIMIT_MS = 60_000;

describe('prazo para jogar', () => {
  const game = startedGame(4, { playTimeLimitSec: 60, judgeTimeLimitSec: 60 });
  const [first] = currentRound(game).participants as [string];

  it('recusa o aviso de prazo antes da hora', () => {
    expectError(game, { type: 'timeout' }, 'deadline-not-reached', ctx(PLAY_LIMIT_MS - 1));
  });

  it('recusa o aviso quando não há prazo', () => {
    const noLimit = act(lobbyWith(3, { playTimeLimitSec: null }), { type: 'startGame' });
    expectError(noLimit, { type: 'timeout' }, 'no-deadline', ctx(PLAY_LIMIT_MS * 100));
  });

  it('joga cartas aleatórias por quem não jogou e abre o julgamento', () => {
    const played = act(game, {
      type: 'playCards',
      playerId: first,
      cardIds: [handOf(game, first)[0]!.id],
    });
    const state = act(played, { type: 'timeout' }, ctx(PLAY_LIMIT_MS));

    expect(state.phase.kind).toBe('judging');
    expect(currentRound(state).submissions).toHaveLength(3);
    expect(state.phase).toMatchObject({ deadline: PLAY_LIMIT_MS + 60_000 });
  });

  it('não joga por quem está desconectado', () => {
    const offline = act(game, { type: 'setConnected', playerId: first, connected: false });
    const state = act(offline, { type: 'timeout' }, ctx(PLAY_LIMIT_MS));
    const players = currentRound(state).submissions.map((s) => s.playerId);
    expect(players).not.toContain(first);
    expect(players).toHaveLength(2);
  });
});

describe('prazo do Czar', () => {
  it('escolhe uma resposta aleatória e encerra a rodada', () => {
    const judging = playAll(startedGame(3, { judgeTimeLimitSec: 30 }), ctx(1000));
    const state = act(judging, { type: 'timeout' }, ctx(1000 + 30_000));
    expect(state.phase.kind).toBe('roundOver');
    expect(state.players.reduce((sum, p) => sum + p.score, 0)).toBe(1);
  });
});
