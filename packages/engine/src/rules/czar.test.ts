import { describe, expect, it } from 'vitest';
import type { CzarRotation } from '../settings';
import { act, currentRound, playRound, startedGame } from '../testing/fixtures';

/** Joga `rounds` rodadas e devolve a sequência de Czares. */
function czarSequence(rotation: CzarRotation, rounds: number, answerIndex = 0): string[] {
  let state = startedGame(4, { czarRotation: rotation });
  const czars = [currentRound(state).czarId!];
  for (let i = 1; i < rounds; i++) {
    state = act(playRound(state, answerIndex), { type: 'startNextRound' });
    czars.push(currentRound(state).czarId!);
  }
  return czars;
}

const seatOf = (id: string) => Number(id.slice(1)) - 1; // "p3" → lugar 2

describe('rodízio do Czar', () => {
  it('sentido horário: avança um lugar por rodada', () => {
    const seats = czarSequence('clockwise', 6).map(seatOf);
    seats.slice(1).forEach((seat, i) => expect(seat).toBe((seats[i]! + 1) % 4));
  });

  it('sentido anti-horário: volta um lugar por rodada', () => {
    const seats = czarSequence('counterclockwise', 6).map(seatOf);
    seats.slice(1).forEach((seat, i) => expect(seat).toBe((seats[i]! + 3) % 4));
  });

  it('vencedor da rodada: quem ganhou vira o Czar', () => {
    let state = startedGame(4, { czarRotation: 'roundWinner' });
    state = playRound(state);
    const winner = state.lastRoundWinnerId;
    state = act(state, { type: 'startNextRound' });
    expect(currentRound(state).czarId!).toBe(winner);
  });

  it('pula jogadores desconectados', () => {
    let state = startedGame(4, { czarRotation: 'clockwise' });
    const czarSeat = seatOf(currentRound(state).czarId!);
    const nextId = `p${((czarSeat + 1) % 4) + 1}`;

    state = playRound(state);
    state = act(state, { type: 'setConnected', playerId: nextId, connected: false });
    state = act(state, { type: 'startNextRound' });

    expect(seatOf(currentRound(state).czarId!)).toBe((czarSeat + 2) % 4);
  });
});
