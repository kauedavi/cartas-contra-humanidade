import { describe, expect, it } from 'vitest';
import { DRAW_FOUR_AMOUNT } from '../cards';
import { CHALLENGE_FAIL_PENALTY } from '../settings';
import { getUnoPlayerView } from '../views';
import { act, ctx, expectError, handIds, handOf, rigged, turnOf } from '../testing/fixtures';

const challenge = (stacking = false) => ({
  houseRules: { wildDrawFourChallenge: true, stacking },
});

/** p1 joga o +4 sobre um 5 rosa. `legal`: p1 não tem outra carta rosa. */
function afterDrawFour(legal: boolean, stacking = false) {
  const state = rigged({
    hands: [
      ['wildDrawFour-a', legal ? 'cyan-1-a' : 'pink-1-a', 'cyan-2-a'],
      ['yellow-1-a', 'yellow-2-a', 'wildDrawFour-b'],
      ['purple-4-a', 'purple-6-a'],
    ],
    top: 'pink-5-a',
    settings: challenge(stacking),
  });
  return act(state, { type: 'playCard', playerId: 'p1', cardId: 'wildDrawFour-a', color: 'cyan' });
}

describe('Desafio do +4 (RUC-5)', () => {
  it('desligada, não há o que desafiar', () => {
    const state = act(
      rigged({
        hands: [['wildDrawFour-a', 'cyan-1-a'], ['yellow-1-a'], ['purple-4-a']],
        top: 'pink-5-a',
        settings: { houseRules: { stacking: false } },
      }),
      { type: 'playCard', playerId: 'p1', cardId: 'wildDrawFour-a', color: 'cyan' },
    );
    expect(turnOf(state).currentId).toBe('p3');
    expectError(state, { type: 'challengeDrawFour', playerId: 'p3' }, 'nothing-to-challenge');
  });

  it('o alvo do +4 pode desafiar; a visão mostra quem jogou, mas não se era legal', () => {
    const state = afterDrawFour(true);
    expect(turnOf(state)).toMatchObject({ currentId: 'p2', drawPenalty: DRAW_FOUR_AMOUNT });
    const view = getUnoPlayerView(state, 'p2');
    expect(view.phase).toMatchObject({ kind: 'turn', drawFourBy: 'p1' });
    expect(JSON.stringify(view)).not.toContain('wasLegal');
    expectError(state, { type: 'challengeDrawFour', playerId: 'p3' }, 'not-your-turn');
  });

  it('+4 ilegal: quem jogou compra 4 e o desafiante joga normalmente', () => {
    const state = act(afterDrawFour(false), { type: 'challengeDrawFour', playerId: 'p2' });
    expect(handOf(state, 'p1')).toHaveLength(2 + DRAW_FOUR_AMOUNT);
    expect(handOf(state, 'p2')).toHaveLength(3);
    expect(turnOf(state)).toMatchObject({
      currentId: 'p2',
      drawPenalty: 0,
      color: 'cyan',
      drawFourChallenge: null,
    });
  });

  it('+4 legal: o desafiante compra 6 e perde a vez', () => {
    const state = act(afterDrawFour(true), { type: 'challengeDrawFour', playerId: 'p2' });
    expect(handOf(state, 'p2')).toHaveLength(3 + DRAW_FOUR_AMOUNT + CHALLENGE_FAIL_PENALTY);
    expect(handOf(state, 'p1')).toHaveLength(2);
    expect(turnOf(state)).toMatchObject({ currentId: 'p3', drawPenalty: 0 });
  });

  it('sem acúmulo, quem não desafia só pode comprar os 4', () => {
    const pending = afterDrawFour(true);
    expectError(
      pending,
      { type: 'playCard', playerId: 'p2', cardId: 'wildDrawFour-b', color: 'pink' },
      'penalty-pending',
    );
    const state = act(pending, { type: 'drawCard', playerId: 'p2' });
    expect(handOf(state, 'p2')).toHaveLength(3 + DRAW_FOUR_AMOUNT);
    expect(turnOf(state)).toMatchObject({ currentId: 'p3', drawFourChallenge: null });
  });

  it('com acúmulo, responder com outro +4 abre um desafio novo, contra quem respondeu', () => {
    const state = act(afterDrawFour(true, true), {
      type: 'playCard',
      playerId: 'p2',
      cardId: 'wildDrawFour-b',
      color: 'pink',
    });
    expect(turnOf(state)).toMatchObject({ currentId: 'p3', drawPenalty: 2 * DRAW_FOUR_AMOUNT });
    expect(turnOf(state).drawFourChallenge?.playedBy).toBe('p2');
    // p2 tinha cartas amarelas, mas a cor que valia era o ciano: o +4 dele era legal.
    const challenged = act(state, { type: 'challengeDrawFour', playerId: 'p3' });
    expect(handOf(challenged, 'p3')).toHaveLength(
      2 + 2 * DRAW_FOUR_AMOUNT + CHALLENGE_FAIL_PENALTY,
    );
  });

  it('com acúmulo, desafiar um +4 ilegal encerra o acúmulo', () => {
    const stacked = rigged({
      hands: [['wildDrawFour-a', 'pink-1-a'], ['yellow-1-a'], ['purple-4-a']],
      top: 'pink-drawTwo-a',
      drawPenalty: 2,
      settings: challenge(true),
    });
    const played = act(stacked, {
      type: 'playCard',
      playerId: 'p1',
      cardId: 'wildDrawFour-a',
      color: 'cyan',
    });
    const state = act(played, { type: 'challengeDrawFour', playerId: 'p2' });
    expect(handIds(state, 'p2')).toEqual(['yellow-1-a']);
    expect(handOf(state, 'p1')).toHaveLength(1 + DRAW_FOUR_AMOUNT);
    expect(turnOf(state)).toMatchObject({ currentId: 'p2', drawPenalty: 0 });
  });

  it('o prazo estourado paga o +4 e fecha o desafio', () => {
    const pending = afterDrawFour(false);
    const deadline = turnOf(pending).deadline ?? 0;
    const state = act(pending, { type: 'timeout' }, ctx(deadline));
    expect(handOf(state, 'p2')).toHaveLength(3 + DRAW_FOUR_AMOUNT);
    expect(turnOf(state).drawFourChallenge).toBeNull();
  });
});
