import { DEFAULT_SETTINGS, type PhaseView, type PlayerView, type PublicPlayer } from '@cah/engine';
import { describe, expect, it } from 'vitest';
import { pawnExpression } from './pawnExpression';

const player = (id: string, connected = true): PublicPlayer => ({
  id,
  name: id,
  score: 0,
  status: 'active',
  connected,
  handSize: 10,
  lastHandSwapRound: null,
});

const blackCard = { id: 'b1', text: '___.', pick: 1 } as const;

function viewWith(phase: PhaseView, players = [player('ana'), player('bia'), player('caio')]) {
  const view: PlayerView = {
    playerId: 'ana',
    hand: [],
    players,
    settings: DEFAULT_SETTINGS,
    phase,
  };
  return view;
}

const playing: PhaseView = {
  kind: 'playing',
  roundNumber: 1,
  czarId: 'ana',
  blackCard,
  participants: ['bia', 'caio'],
  submittedIds: ['bia'],
  deadline: null,
  yourSubmission: null,
};

const result = {
  roundNumber: 1,
  czarId: 'ana',
  blackCard,
  winnerId: 'bia',
  answers: [
    { playerId: 'bia', cards: [{ id: 'w1', text: 'a' }], votes: 0 },
    { playerId: 'caio', cards: [{ id: 'w2', text: 'b' }], votes: 0 },
  ],
};

describe('expressão automática dos peões', () => {
  it('na jogada: o Czar fica entediado e quem já jogou fica convencido', () => {
    const view = viewWith(playing);
    expect(pawnExpression(view, 'ana', 'neutral')).toBe('bored');
    expect(pawnExpression(view, 'bia', 'neutral')).toBe('smug');
    expect(pawnExpression(view, 'caio', 'happy')).toBe('happy');
  });

  it('no resultado: o vencedor ri, o Czar fica convencido e quem perdeu reage', () => {
    const view = viewWith({ kind: 'roundOver', result });
    expect(pawnExpression(view, 'bia', 'neutral')).toBe('laughing');
    expect(pawnExpression(view, 'ana', 'neutral')).toBe('smug');
    expect(pawnExpression(view, 'caio', 'neutral')).not.toBe('neutral');
  });

  it('no fim da partida: o campeão fica com estrelas nos olhos e os outros choram', () => {
    const view = viewWith({ kind: 'gameOver', result });
    expect(pawnExpression(view, 'bia', 'neutral')).toBe('starstruck');
    expect(pawnExpression(view, 'caio', 'neutral')).toBe('crying');
  });

  it('quem está desconectado dorme', () => {
    const view = viewWith(playing, [player('ana'), player('bia', false), player('caio')]);
    expect(pawnExpression(view, 'bia', 'neutral')).toBe('sleepy');
  });
});
