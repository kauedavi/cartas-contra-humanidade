import { DEFAULT_SETTINGS, type PhaseView, type PlayerView, type PublicPlayer } from '@cah/engine';
import { describe, expect, it } from 'vitest';
import { flightsBetween } from './cardFlights';

const player = (id: string, handSize = 10): PublicPlayer => ({
  id,
  name: id,
  score: 0,
  status: 'active',
  connected: true,
  handSize,
  lastHandSwapRound: null,
});

const blackCard = { id: 'b1', text: '___.', pick: 1 } as const;

function playing(roundNumber: number, submittedIds: string[] = []): PhaseView {
  return {
    kind: 'playing',
    roundNumber,
    czarId: 'ana',
    blackCard,
    participants: ['bia', 'caio'],
    submittedIds,
    deadline: null,
    yourSubmission: null,
  };
}

function viewOf(phase: PhaseView, players: PublicPlayer[]): PlayerView {
  return { playerId: 'ana', hand: [], players, settings: DEFAULT_SETTINGS, phase };
}

const judging: PhaseView = {
  kind: 'judging',
  roundNumber: 1,
  czarId: 'ana',
  blackCard,
  deadline: null,
  answers: [null, null],
  revealedCount: 0,
  votedIds: [],
  canVote: false,
  yourAnswerIndex: null,
  yourVote: null,
};

describe('cartas voando do monte', () => {
  it('no começo da partida, todos compram a mão e o Czar pega a carta preta', () => {
    const view = viewOf(playing(1), [player('ana'), player('bia')]);
    expect(flightsBetween(null, view)).toEqual([
      { kind: 'black', playerId: 'ana' },
      { kind: 'white', playerId: 'ana', count: 10 },
      { kind: 'white', playerId: 'bia', count: 10 },
    ]);
  });

  it('numa rodada nova, quem jogou compra o que gastou', () => {
    const before = viewOf(judging, [player('ana', 10), player('bia', 9), player('caio', 9)]);
    const after = viewOf(playing(2), [player('ana', 10), player('bia', 10), player('caio', 10)]);
    expect(flightsBetween(before, after)).toEqual([
      { kind: 'black', playerId: 'ana' },
      { kind: 'white', playerId: 'bia', count: 1 },
      { kind: 'white', playerId: 'caio', count: 1 },
    ]);
  });

  it('dentro da mesma rodada, jogar cartas não faz ninguém comprar', () => {
    const before = viewOf(playing(2), [player('ana'), player('bia', 10)]);
    const after = viewOf(playing(2, ['bia']), [player('ana'), player('bia', 9)]);
    expect(flightsBetween(before, after)).toEqual([]);
  });

  it('ao reabrir a página no meio da partida, só mostra o Czar pegando a preta', () => {
    const view = viewOf(playing(4), [player('ana'), player('bia')]);
    expect(flightsBetween(null, view)).toEqual([{ kind: 'black', playerId: 'ana' }]);
  });

  it('quem entra no meio da partida não "compra" a mão inteira', () => {
    const before = viewOf(playing(2), [player('ana')]);
    const after = viewOf(playing(2), [player('ana'), player('bia')]);
    expect(flightsBetween(before, after)).toEqual([]);
  });

  it('fora da fase de jogar, nada voa', () => {
    expect(flightsBetween(null, viewOf(judging, [player('ana')]))).toEqual([]);
  });
});
