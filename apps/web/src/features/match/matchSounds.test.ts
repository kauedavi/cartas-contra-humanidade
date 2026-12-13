import { DEFAULT_SETTINGS, type PhaseView, type PlayerView, type RoundResult } from '@cah/engine';
import { describe, expect, it } from 'vitest';
import { isTicking, soundsBetween } from './matchSounds';

const blackCard = { id: 'b1', text: 'Eu gosto de ___.', pick: 1 } as const;
const card = (id: string) => ({ id, text: id });

const playing = (roundNumber: number, submittedIds: string[] = []): PhaseView => ({
  kind: 'playing',
  roundNumber,
  czarId: 'ana',
  blackCard,
  participants: ['bia', 'caio'],
  submittedIds,
  deadline: null,
  yourSubmission: null,
});

const judging = (revealedCount: number): PhaseView => ({
  kind: 'judging',
  roundNumber: 1,
  czarId: 'ana',
  blackCard,
  deadline: null,
  answers: [null, null],
  revealedCount,
  votedIds: [],
  canVote: false,
  yourAnswerIndex: null,
  yourVote: null,
});

const result: RoundResult = {
  roundNumber: 1,
  czarId: 'ana',
  blackCard,
  winnerId: 'bia',
  answers: [],
};

const view = (phase: PhaseView, handSize = 10): PlayerView => ({
  playerId: 'bia',
  hand: Array.from({ length: handSize }, (_, i) => card(`w${i}`)),
  players: [],
  settings: DEFAULT_SETTINGS,
  phase,
});

describe('sons da partida', () => {
  it('embaralha quando a partida começa', () => {
    expect(soundsBetween(null, view(playing(1)))).toEqual(['shuffle']);
  });

  it('nova rodada vira a carta preta e a mão é completada', () => {
    const sounds = soundsBetween(view({ kind: 'roundOver', result }, 9), view(playing(2)));
    expect(sounds).toEqual(expect.arrayContaining(['flip', 'draw']));
  });

  it('carta jogada na mesa', () => {
    expect(soundsBetween(view(playing(1)), view(playing(1, ['caio'])))).toEqual(['play']);
  });

  it('o Czar revela uma resposta', () => {
    expect(soundsBetween(view(judging(0)), view(judging(1)))).toEqual(['flip']);
  });

  it('ponto ao fim da rodada e vitória ao fim da partida', () => {
    expect(soundsBetween(view(judging(2)), view({ kind: 'roundOver', result }))).toEqual(['point']);
    expect(soundsBetween(view(judging(2)), view({ kind: 'gameOver', result }))).toEqual([
      'victory',
    ]);
  });

  it('nada muda, nenhum som', () => {
    expect(soundsBetween(view(playing(1)), view(playing(1)))).toEqual([]);
  });

  it('o relógio só faz tique nos últimos segundos', () => {
    expect(isTicking(null)).toBe(false);
    expect(isTicking(30)).toBe(false);
    expect(isTicking(3)).toBe(true);
    expect(isTicking(0)).toBe(false);
  });
});
