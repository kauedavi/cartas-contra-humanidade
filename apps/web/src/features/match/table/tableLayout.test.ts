import { DEFAULT_SETTINGS, type PhaseView, type PlayerView, type PublicPlayer } from '@cah/engine';
import { describe, expect, it } from 'vitest';
import {
  answerPositions,
  answerText,
  roomRotationOf,
  seatsOf,
  tableCardsOf,
  tableRadiusOf,
} from './tableLayout';
import { seatHandsPoint } from './tablePoints';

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
const white = (id: string) => ({ id, text: `carta ${id}` });

function viewOf(playerId: string, phase: PhaseView): PlayerView {
  return {
    playerId,
    hand: [],
    players: [player('ana'), player('bia'), player('caio')],
    settings: DEFAULT_SETTINGS,
    phase,
  };
}

const judging = (revealedCount: number): PhaseView => ({
  kind: 'judging',
  roundNumber: 2,
  czarId: 'ana',
  blackCard,
  deadline: null,
  answers: [
    revealedCount > 0 ? { cards: [white('w1')] } : null,
    revealedCount > 1 ? { cards: [white('w2')] } : null,
  ],
  revealedCount,
  votedIds: [],
  canVote: false,
  yourAnswerIndex: null,
  yourVote: null,
});

describe('seatsOf', () => {
  it('coloca o jogador local na frente (ângulo 0)', () => {
    const me = seatsOf(viewOf('caio', judging(0))).find((seat) => seat.isMe);
    expect(me?.player.id).toBe('caio');
    expect(me?.angle).toBe(0);
  });

  it('guarda a posição de cada jogador na lista', () => {
    const indexes = seatsOf(viewOf('bia', judging(0))).map((seat) => seat.index);
    expect(indexes).toEqual([0, 1, 2]);
  });
});

describe('roomRotationOf', () => {
  /** Ângulo de um lugar "na sala": o ângulo na mesa de quem olha, desfeito o giro da sala. */
  function angleInRoom(viewerId: string, seatId: string): number {
    const view = viewOf(viewerId, judging(0));
    const seat = seatsOf(view).find((item) => item.player.id === seatId);
    const turn = 2 * Math.PI;
    const angle = (seat?.angle ?? Number.NaN) - roomRotationOf(view);
    return ((angle % turn) + turn) % turn;
  }

  it('deixa cada lugar no mesmo canto da sala para todos os jogadores', () => {
    for (const seatId of ['ana', 'bia', 'caio']) {
      const fromAna = angleInRoom('ana', seatId);
      expect(angleInRoom('bia', seatId)).toBeCloseTo(fromAna);
      expect(angleInRoom('caio', seatId)).toBeCloseTo(fromAna);
    }
  });

  it('não gira a sala para o primeiro jogador', () => {
    expect(roomRotationOf(viewOf('ana', judging(0)))).toBe(0);
  });
});

describe('tableCardsOf', () => {
  it('na jogada, mostra a carta preta e uma pilha virada para cada um que já jogou', () => {
    const phase: PhaseView = {
      kind: 'playing',
      roundNumber: 1,
      czarId: 'ana',
      blackCard,
      participants: ['bia', 'caio'],
      submittedIds: ['bia'],
      deadline: null,
      yourSubmission: null,
    };
    const cards = tableCardsOf(viewOf('caio', phase), null);
    expect(cards.map((card) => card.color)).toEqual(['black', 'white']);
    expect(cards[1]?.isFaceUp).toBe(false);
    expect(cards[1]?.text).toBe('');
  });

  it('a pilha jogada sai da mão de quem jogou, e a preta sai da mão do Czar', () => {
    const phase: PhaseView = {
      kind: 'playing',
      roundNumber: 1,
      czarId: 'ana',
      blackCard,
      participants: ['bia', 'caio'],
      submittedIds: ['bia'],
      deadline: null,
      yourSubmission: null,
    };
    const view = viewOf('caio', phase);
    const seats = seatsOf(view);
    const handsOf = (id: string) =>
      seatHandsPoint(seats.find((seat) => seat.player.id === id)!.angle, tableRadiusOf(view));
    const [black, played] = tableCardsOf(view, null);
    expect(black?.from).toEqual(handsOf('ana'));
    expect(black?.delayS).toBeGreaterThan(0);
    expect(played?.from).toEqual(handsOf('bia'));
  });

  it('no julgamento, a carta preta já está na mesa (não sai de mão nenhuma)', () => {
    const [black] = tableCardsOf(viewOf('bia', judging(0)), null);
    expect(black?.from).toBeUndefined();
  });

  it('a carta preta mostra a lacuna como traço comprido', () => {
    const [black] = tableCardsOf(viewOf('bia', judging(0)), null);
    expect(black?.text).toBe('Eu gosto de ______.');
  });

  it('para o Czar, só a próxima resposta escondida pode ser revelada', () => {
    const answers = tableCardsOf(viewOf('ana', judging(0)), null).slice(1);
    expect(answers.map((card) => card.action)).toEqual([{ kind: 'reveal' }, null]);
  });

  it('com tudo revelado, o Czar pode escolher qualquer resposta', () => {
    const answers = tableCardsOf(viewOf('ana', judging(2)), 1).slice(1);
    expect(answers.map((card) => card.action)).toEqual([
      { kind: 'choose', answerIndex: 0 },
      { kind: 'choose', answerIndex: 1 },
    ]);
    expect(answers.map((card) => card.isHighlighted)).toEqual([false, true]);
  });

  it('quem não é o Czar não clica em nada e não vê o texto escondido', () => {
    const answers = tableCardsOf(viewOf('bia', judging(1)), null).slice(1);
    expect(answers.every((card) => card.action === null)).toBe(true);
    expect(answers.map((card) => card.text)).toEqual(['carta w1', '']);
  });

  it('no resultado, destaca a vencedora e mostra o autor de cada resposta', () => {
    const phase: PhaseView = {
      kind: 'roundOver',
      result: {
        roundNumber: 2,
        czarId: 'ana',
        blackCard,
        winnerId: 'caio',
        answers: [
          { playerId: 'bia', cards: [white('w1')], votes: 0 },
          { playerId: 'caio', cards: [white('w2')], votes: 0 },
        ],
      },
    };
    const answers = tableCardsOf(viewOf('ana', phase), null).slice(1);
    expect(answers.map((card) => card.footer)).toEqual(['BIA', 'CAIO']);
    expect(answers.map((card) => card.isHighlighted)).toEqual([false, true]);
  });

  it('a mesma resposta mantém a chave do julgamento ao resultado (a carta desliza, não pisca)', () => {
    const judgingKeys = tableCardsOf(viewOf('ana', judging(2)), null).map((card) => card.key);
    const resultKeys = tableCardsOf(
      viewOf('ana', {
        kind: 'roundOver',
        result: {
          roundNumber: 2,
          czarId: 'ana',
          blackCard,
          winnerId: 'bia',
          answers: [
            { playerId: 'bia', cards: [white('w1')], votes: 0 },
            { playerId: 'caio', cards: [white('w2')], votes: 0 },
          ],
        },
      }),
      null,
    ).map((card) => card.key);
    expect(resultKeys).toEqual(judgingKeys);
  });
});

describe('answerText', () => {
  it('numera as cartas quando a resposta tem mais de uma', () => {
    expect(answerText([white('a'), white('b')])).toBe('1) carta a\n2) carta b');
  });

  it('uma carta só aparece sem número', () => {
    expect(answerText([white('a')])).toBe('carta a');
  });
});

describe('answerPositions', () => {
  it('até cinco respostas ficam numa linha só, centralizada', () => {
    const positions = answerPositions(3, 1.5);
    expect(new Set(positions.map((p) => p[2])).size).toBe(1);
    expect(positions[1]?.[0]).toBeCloseTo(0);
  });

  it('mais de cinco respostas viram duas linhas', () => {
    expect(new Set(answerPositions(9, 1.9).map((p) => p[2])).size).toBe(2);
  });

  it('todas as respostas cabem em cima da mesa', () => {
    const radius = 1.9;
    for (const [x, , z] of answerPositions(9, radius)) {
      expect(Math.hypot(x, z)).toBeLessThan(radius);
    }
  });
});
