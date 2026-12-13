import { describe, expect, it } from 'vitest';
import { HAND_SIZE } from '../settings';
import {
  act,
  currentRound,
  expectError,
  playAll,
  playRound,
  revealAll,
  startedGame,
} from '../testing/fixtures';

const judging = playAll(startedGame(4));
const czarId = currentRound(judging).czarId!;
const notCzar = currentRound(judging).participants[0]!;

describe('julgamento', () => {
  it('o Czar revela uma resposta por vez', () => {
    const state = act(judging, { type: 'revealNext', playerId: czarId });
    expect(state.phase).toMatchObject({ kind: 'judging', revealedCount: 1 });
  });

  it('só o Czar revela e escolhe', () => {
    expectError(judging, { type: 'revealNext', playerId: notCzar }, 'not-czar');
    expectError(
      revealAll(judging),
      { type: 'chooseWinner', playerId: notCzar, answerIndex: 0 },
      'not-czar',
    );
  });

  it('não revela além do número de respostas', () => {
    expectError(revealAll(judging), { type: 'revealNext', playerId: czarId }, 'nothing-to-reveal');
  });

  it('só escolhe depois de revelar todas', () => {
    expectError(
      judging,
      { type: 'chooseWinner', playerId: czarId, answerIndex: 0 },
      'answers-not-revealed',
    );
  });

  it.each([-1, 3, 1.5])('recusa posição de resposta inválida: %s', (answerIndex) => {
    expectError(
      revealAll(judging),
      { type: 'chooseWinner', playerId: czarId, answerIndex },
      'invalid-answer',
    );
  });

  it('o autor da resposta escolhida ganha 1 ponto e as mãos voltam a ter 10 cartas', () => {
    const revealed = revealAll(judging);
    if (revealed.phase.kind !== 'judging') throw new Error('fase inesperada');
    const expectedWinner = revealed.phase.order[1];

    const state = act(revealed, { type: 'chooseWinner', playerId: czarId, answerIndex: 1 });

    expect(state.phase).toMatchObject({ kind: 'roundOver', winnerId: expectedWinner });
    expect(state.players.find((p) => p.id === expectedWinner)?.score).toBe(1);
    expect(state.players.every((p) => p.hand.length === HAND_SIZE)).toBe(true);
    expect(state.lastRoundWinnerId).toBe(expectedWinner);
  });

  it('a próxima rodada começa com outro Czar', () => {
    const next = act(playRound(startedGame(4)), { type: 'startNextRound' });
    expect(currentRound(next).number).toBe(2);
    expect(currentRound(next).czarId!).not.toBe(czarId);
  });

  it('startNextRound só funciona no fim de uma rodada', () => {
    expectError(judging, { type: 'startNextRound' }, 'wrong-phase');
  });
});

describe('fim de jogo', () => {
  it('termina quando alguém atinge a meta de pontos', () => {
    const state = playRound(startedGame(3, { pointsToWin: 1 }));
    const { phase } = state;
    expect(phase.kind).toBe('gameOver');
    if (phase.kind !== 'gameOver') return;
    expect(state.players.find((p) => p.id === phase.winnerId)?.score).toBe(1);
    expectError(state, { type: 'startNextRound' }, 'wrong-phase');
  });
});
