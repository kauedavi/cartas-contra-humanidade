import { describe, expect, it } from 'vitest';
import { act, currentRound, handOf, playAll, playRound, startedGame } from './testing/fixtures';
import { getPlayerView } from './views';

const game = startedGame(4);
const round = currentRound(game);
const [first, second] = round.participants as [string, string];

describe('visão de cada jogador', () => {
  it('mostra só a própria mão; dos outros, apenas a quantidade de cartas', () => {
    const view = getPlayerView(game, first);
    expect(view.hand).toEqual(handOf(game, first));
    expect(view.players.find((p) => p.id === second)).toMatchObject({ handSize: 10 });
    expect(JSON.stringify(view)).not.toContain(handOf(game, second)[0]!.text);
  });

  it('durante as jogadas, mostra quem jogou mas não o quê', () => {
    const card = handOf(game, first)[0]!;
    const state = act(game, { type: 'playCards', playerId: first, cardIds: [card.id] });

    const othersView = getPlayerView(state, second);
    expect(othersView.phase).toMatchObject({ submittedIds: [first], yourSubmission: null });
    expect(JSON.stringify(othersView)).not.toContain(card.text);

    expect(getPlayerView(state, first).phase).toMatchObject({ yourSubmission: [card] });
  });

  it('no julgamento, esconde respostas não reveladas e os autores', () => {
    const judging = playAll(game);
    const state = act(judging, { type: 'revealNext', playerId: round.czarId! });
    const view = getPlayerView(state, second);

    if (view.phase.kind !== 'judging') throw new Error('fase inesperada');
    expect(view.phase.answers[0]).not.toBeNull();
    expect(view.phase.answers.slice(1)).toEqual([null, null]);
    expect(JSON.stringify(view.phase.answers)).not.toContain('playerId');
  });

  it('no fim da rodada, revela o autor de cada resposta', () => {
    const view = getPlayerView(playRound(game), second);
    if (view.phase.kind !== 'roundOver') throw new Error('fase inesperada');
    expect(view.phase.result.answers.map((a) => a.playerId).sort()).toEqual(
      [...round.participants].sort(),
    );
  });

  it('na votação, mostra a posição da sua resposta e quem já votou, sem dizer em quem', () => {
    const judging = playAll(startedGame(3, { ruleStyle: 'godIsDead' }));
    if (judging.phase.kind !== 'judging') throw new Error('fase inesperada');
    const [author, other] = judging.phase.order as [string, string];
    const state = act(judging, { type: 'vote', playerId: author, answerIndex: 1 });

    const view = getPlayerView(state, other);
    expect(view.phase).toMatchObject({
      kind: 'judging',
      canVote: true,
      yourAnswerIndex: 1,
      yourVote: null,
      votedIds: [author],
    });
    expect(getPlayerView(state, author).phase).toMatchObject({ yourVote: 1, yourAnswerIndex: 0 });
  });
});
