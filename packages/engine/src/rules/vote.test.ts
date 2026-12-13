import { describe, expect, it } from 'vitest';
import type { GameState } from '../state';
import { act, ctx, currentRound, expectError, playAll, startedGame } from '../testing/fixtures';

const godIsDead = { ruleStyle: 'godIsDead' } as const;

/** Posição na ordem de julgamento da resposta de `authorId`. */
function indexOf(state: GameState, authorId: string): number {
  if (state.phase.kind !== 'judging') throw new Error('indexOf exige a fase judging');
  return state.phase.order.indexOf(authorId);
}

describe('Deus Está Morto (votação)', () => {
  const playing = startedGame(4, godIsDead);
  const judging = playAll(playing);
  const [p1, p2, p3, p4] = currentRound(playing).participants as [string, string, string, string];

  it('não há Czar: todos os jogadores participam', () => {
    expect(currentRound(playing).czarId).toBeNull();
    expect(currentRound(playing).participants).toHaveLength(4);
  });

  it('as respostas já aparecem todas abertas para votar', () => {
    expect(judging.phase).toMatchObject({ kind: 'judging', revealedCount: 4, votes: [] });
  });

  it('ninguém pode revelar nem escolher como Czar', () => {
    expectError(judging, { type: 'revealNext', playerId: p1 }, 'not-czar');
    expectError(judging, { type: 'chooseWinner', playerId: p1, answerIndex: 0 }, 'not-czar');
  });

  it('não dá para votar na própria resposta nem votar duas vezes', () => {
    expectError(
      judging,
      { type: 'vote', playerId: p1, answerIndex: indexOf(judging, p1) },
      'own-answer',
    );
    const voted = act(judging, { type: 'vote', playerId: p1, answerIndex: indexOf(judging, p2) });
    expectError(
      voted,
      { type: 'vote', playerId: p1, answerIndex: indexOf(judging, p3) },
      'already-voted',
    );
  });

  it('recusa voto de posição inválida', () => {
    expectError(judging, { type: 'vote', playerId: p1, answerIndex: 9 }, 'invalid-answer');
  });

  it('no estilo padrão não existe votação', () => {
    const standard = playAll(startedGame(4));
    const voter = currentRound(standard).participants[0]!;
    expectError(standard, { type: 'vote', playerId: voter, answerIndex: 0 }, 'not-a-voter');
  });

  it('quando todos votam, a resposta mais votada ganha o ponto', () => {
    const votes: [string, string][] = [
      [p1, p2],
      [p3, p2],
      [p4, p2],
      [p2, p1],
    ];
    const state = votes.reduce(
      (current, [voter, author]) =>
        act(current, { type: 'vote', playerId: voter, answerIndex: indexOf(judging, author) }),
      judging,
    );
    expect(state.phase).toMatchObject({ kind: 'roundOver', winnerId: p2 });
    expect(state.players.find((p) => p.id === p2)?.score).toBe(1);
  });

  it('empate é decidido por sorteio entre os empatados', () => {
    const votes: [string, string][] = [
      [p1, p2],
      [p2, p1],
      [p3, p1],
      [p4, p2],
    ];
    const winners = new Set(
      [1, 2, 3, 4, 5, 6].map((seed) => {
        const state = votes.reduce(
          (current, [voter, author]) =>
            act(
              current,
              { type: 'vote', playerId: voter, answerIndex: indexOf(judging, author) },
              ctx(0, seed),
            ),
          judging,
        );
        if (state.phase.kind !== 'roundOver') throw new Error('a rodada devia ter acabado');
        return state.phase.winnerId;
      }),
    );
    expect([...winners].every((id) => id === p1 || id === p2)).toBe(true);
  });

  it('quem cai deixa de ser esperado na votação', () => {
    const partial = [p1, p2, p3].reduce(
      (current, voter) =>
        act(current, {
          type: 'vote',
          playerId: voter,
          answerIndex: indexOf(judging, voter === p1 ? p2 : p1),
        }),
      judging,
    );
    expect(partial.phase.kind).toBe('judging');
    const state = act(partial, { type: 'setConnected', playerId: p4, connected: false });
    expect(state.phase.kind).toBe('roundOver');
  });

  it('o prazo encerra a votação com os votos que já chegaram', () => {
    const timed = playAll(startedGame(4, { ...godIsDead, judgeTimeLimitSec: 30 }));
    const voted = act(timed, { type: 'vote', playerId: p1, answerIndex: indexOf(timed, p3) });
    const state = act(voted, { type: 'timeout' }, ctx(60_000));
    expect(state.phase).toMatchObject({ kind: 'roundOver', winnerId: p3 });
  });

  it('o resultado mostra quantos votos cada resposta recebeu', () => {
    const state = [p1, p2, p3, p4].reduce(
      (current, voter) =>
        act(current, {
          type: 'vote',
          playerId: voter,
          answerIndex: indexOf(judging, voter === p4 ? p1 : p4),
        }),
      judging,
    );
    const { phase } = state;
    if (phase.kind !== 'roundOver') throw new Error('a rodada devia ter acabado');
    const votesFor = (id: string) => phase.votes.filter((v) => v.authorId === id).length;
    expect(votesFor(p4)).toBe(3);
    expect(votesFor(p1)).toBe(1);
  });
});
