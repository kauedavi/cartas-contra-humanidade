import type { PhaseView } from '@cah/engine';
import { describe, expect, it } from 'vitest';
import { cinematicsFor, shotFor, showsOwnPawn } from './cinematics';

/** Primeira cena da fase (a que toca primeiro). */
const cinematicFor = (phase: PhaseView) => cinematicsFor(phase)[0] ?? null;

const blackCard = { id: 'b1', text: 'Eu gosto de ___.', pick: 1 } as const;

const playing = (roundNumber: number): PhaseView => ({
  kind: 'playing',
  roundNumber,
  czarId: 'ana',
  blackCard,
  participants: ['bia', 'caio'],
  submittedIds: [],
  deadline: null,
  yourSubmission: null,
});

const result = {
  roundNumber: 3,
  czarId: 'ana',
  blackCard,
  winnerId: 'bia',
  answers: [{ playerId: 'bia', cards: [{ id: 'w1', text: 'sim' }], votes: 0 }],
} as const;

describe('cinematicFor', () => {
  it('a primeira rodada abre com o passeio pela sala', () => {
    expect(cinematicFor(playing(1))?.kind).toBe('opening');
  });

  it('depois do passeio, a primeira rodada também mostra a carta preta', () => {
    expect(cinematicsFor(playing(1)).map((scene) => scene.kind)).toEqual(['opening', 'blackCard']);
  });

  it('as rodadas seguintes mostram a carta preta', () => {
    expect(cinematicFor(playing(2))?.kind).toBe('blackCard');
  });

  it('cada rodada tem a própria cena (chaves diferentes)', () => {
    expect(cinematicFor(playing(2))?.key).not.toBe(cinematicFor(playing(3))?.key);
  });

  it('o julgamento fica na vista das respostas até a fase mudar', () => {
    const judging: PhaseView = {
      kind: 'judging',
      roundNumber: 2,
      czarId: 'ana',
      blackCard,
      deadline: null,
      answers: [null],
      revealedCount: 0,
      votedIds: [],
      canVote: false,
      yourAnswerIndex: null,
      yourVote: null,
    };
    expect(cinematicFor(judging)).toMatchObject({ kind: 'answers', durationMs: null });
  });

  it('o fim da rodada foca no vencedor; o fim da partida também', () => {
    expect(cinematicFor({ kind: 'roundOver', result })).toMatchObject({
      kind: 'winner',
      focusPlayerId: 'bia',
    });
    expect(cinematicFor({ kind: 'gameOver', result })).toMatchObject({
      kind: 'victory',
      focusPlayerId: 'bia',
    });
  });

  it('sem partida em andamento, não há cena', () => {
    expect(cinematicFor({ kind: 'waitingForPlayers' })).toBeNull();
  });
});

describe('shotFor', () => {
  it('sem cena, a câmera fica no próprio lugar e segue o mouse', () => {
    expect(shotFor(null, { radius: 1.5, focusAngle: null })).toMatchObject({
      kind: 'fixed',
      mouseLook: true,
    });
  });

  it('sem saber onde está o vencedor, volta para a primeira pessoa', () => {
    const winner = cinematicFor({ kind: 'roundOver', result });
    expect(shotFor(winner, { radius: 1.5, focusAngle: null }).id).toBe('primeira-pessoa');
  });

  it('o close do vencedor aponta para o lugar dele', () => {
    const winner = cinematicFor({ kind: 'roundOver', result });
    const shot = shotFor(winner, { radius: 1.5, focusAngle: Math.PI });
    expect(shot.kind).toBe('fixed');
    if (shot.kind === 'fixed') expect(shot.target[2]).toBeLessThan(0);
  });
});

describe('showsOwnPawn', () => {
  it('na primeira pessoa o próprio boneco fica escondido (senão tamparia a câmera)', () => {
    expect(showsOwnPawn(null)).toBe(false);
    expect(showsOwnPawn(cinematicFor(playing(1)))).toBe(true);
  });
});
