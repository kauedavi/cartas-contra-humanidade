import { DEFAULT_SETTINGS, type PhaseView, type PlayerView, type PublicPlayer } from '@cah/engine';
import { describe, expect, it } from 'vitest';
import { captionFor } from './cinematicCaption';
import { cinematicsFor } from './cinematics';

const player = (id: string): PublicPlayer => ({
  id,
  name: id.toUpperCase(),
  score: 0,
  status: 'active',
  connected: true,
  handSize: 10,
  lastHandSwapRound: null,
});

const blackCard = { id: 'b1', text: 'Eu gosto de ___.', pick: 1 } as const;

function viewOf(playerId: string, phase: PhaseView): PlayerView {
  return {
    playerId,
    hand: [],
    players: [player('ana'), player('bia')],
    settings: DEFAULT_SETTINGS,
    phase,
  };
}

function captionOf(playerId: string, phase: PhaseView) {
  return captionFor(cinematicsFor(phase)[0]!, viewOf(playerId, phase));
}

const playing: PhaseView = {
  kind: 'playing',
  roundNumber: 2,
  czarId: 'ana',
  blackCard,
  participants: ['bia'],
  submittedIds: [],
  deadline: null,
  yourSubmission: null,
};

const judging = (revealedCount: number): PhaseView => ({
  kind: 'judging',
  roundNumber: 2,
  czarId: 'ana',
  blackCard,
  deadline: null,
  answers: [revealedCount > 0 ? { cards: [{ id: 'w1', text: 'sim' }] } : null],
  revealedCount,
  votedIds: [],
  canVote: false,
  yourAnswerIndex: null,
  yourVote: null,
});

const result = {
  roundNumber: 2,
  czarId: 'ana',
  blackCard,
  winnerId: 'bia',
  answers: [{ playerId: 'bia', cards: [{ id: 'w1', text: 'sim' }], votes: 0 }],
} as const;

describe('captionFor', () => {
  it('a carta preta é apresentada como "Carta da rodada", com o número e o Czar', () => {
    expect(captionOf('bia', playing)).toEqual({
      title: 'Carta da rodada',
      subtitle: 'Rodada 2 · Czar: ANA',
    });
  });

  it('quem é o Czar lê "você é o Czar"', () => {
    expect(captionOf('ana', playing).subtitle).toBe('Rodada 2 · você é o Czar');
  });

  it('no julgamento, o Czar recebe a instrução do que fazer agora', () => {
    expect(captionOf('ana', judging(0))).toEqual({
      title: 'Qual é a mais engraçada?',
      subtitle: 'Clique nas cartas viradas para revelar as respostas.',
    });
    expect(captionOf('ana', judging(1)).subtitle).toBe(
      'Clique na sua favorita e confirme no painel.',
    );
  });

  it('no julgamento, os outros jogadores sabem quem está escolhendo', () => {
    expect(captionOf('bia', judging(0)).subtitle).toBe('ANA está escolhendo a melhor resposta.');
  });

  it('o vencedor é chamado pelo nome, ou de "você"', () => {
    expect(captionOf('ana', { kind: 'roundOver', result }).title).toBe('BIA ganhou a rodada!');
    expect(captionOf('bia', { kind: 'gameOver', result }).title).toBe('Você venceu a partida!');
  });
});
