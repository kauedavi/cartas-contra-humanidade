import { describe, expect, it } from 'vitest';
import {
  act,
  blackCard,
  currentRound,
  expectError,
  handOf,
  playAll,
  startedGame,
  withBlackCard,
} from '../testing/fixtures';

const game = startedGame(4);
const round = currentRound(game);
const [first, second] = round.participants as [string, string, string];
const firstHand = handOf(game, first);

describe('jogar cartas', () => {
  it('tira a carta da mão e registra a resposta', () => {
    const card = firstHand[0]!;
    const state = act(game, { type: 'playCards', playerId: first, cardIds: [card.id] });

    expect(handOf(state, first)).not.toContainEqual(card);
    expect(currentRound(state).submissions).toEqual([{ playerId: first, cards: [card] }]);
    expect(state.phase.kind).toBe('playing');
  });

  it('o Czar não joga', () => {
    const cardIds = [handOf(game, round.czarId!)[0]!.id];
    expectError(game, { type: 'playCards', playerId: round.czarId!, cardIds }, 'czar-cannot-play');
  });

  it('não joga duas vezes', () => {
    const state = act(game, { type: 'playCards', playerId: first, cardIds: [firstHand[0]!.id] });
    expectError(
      state,
      { type: 'playCards', playerId: first, cardIds: [firstHand[1]!.id] },
      'already-submitted',
    );
  });

  it('recusa quantidade errada, carta repetida e carta que não está na mão', () => {
    const [a, b] = [firstHand[0]!, firstHand[1]!];
    const otherCard = handOf(game, second)[0]!.id;
    expectError(game, { type: 'playCards', playerId: first, cardIds: [] }, 'wrong-card-count');
    expectError(
      game,
      { type: 'playCards', playerId: first, cardIds: [a.id, b.id] },
      'wrong-card-count',
    );
    expectError(
      game,
      { type: 'playCards', playerId: first, cardIds: [otherCard] },
      'card-not-in-hand',
    );

    const pickTwo = withBlackCard(game, blackCard(99, 2));
    expectError(
      pickTwo,
      { type: 'playCards', playerId: first, cardIds: [a.id, a.id] },
      'duplicate-card',
    );
  });

  it('em "Escolha 2", guarda as cartas na ordem escolhida', () => {
    const pickTwo = withBlackCard(game, blackCard(99, 2));
    const [a, b] = [firstHand[0]!, firstHand[1]!];
    const state = act(pickTwo, { type: 'playCards', playerId: first, cardIds: [b.id, a.id] });
    expect(currentRound(state).submissions[0]!.cards.map((c) => c.id)).toEqual([b.id, a.id]);
  });

  it('quem não participa da rodada não joga', () => {
    expectError(
      game,
      { type: 'playCards', playerId: 'intruso', cardIds: ['w1'] },
      'not-a-participant',
    );
  });

  it('quando todos jogam, começa o julgamento com as respostas embaralhadas', () => {
    const state = playAll(game);
    expect(state.phase.kind).toBe('judging');
    if (state.phase.kind !== 'judging') return;
    expect([...state.phase.order].sort()).toEqual([...round.participants].sort());
    expect(state.phase.revealedCount).toBe(0);
  });
});
