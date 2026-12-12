import { discardCards, drawCards } from '../pile';
import { isEligible, type Player, type PlayerId } from '../players';
import { shuffle, type RandomSource } from '../random';
import { HAND_SIZE, MIN_PLAYERS, deadlineFrom } from '../settings';
import type { ActionContext, GameState } from '../state';
import { chooseCzar } from './czar';

/**
 * Começa uma nova rodada: ativa quem estava esperando, completa as mãos,
 * escolhe o Czar e revela a carta preta. Sem jogadores suficientes,
 * a partida fica em `waitingForPlayers`.
 */
export function beginRound(state: GameState, ctx: ActionContext): GameState {
  const prepared = refillHands(activateWaitingPlayers(state), ctx.random);
  const eligible = prepared.players.filter(isEligible);

  if (eligible.length < MIN_PLAYERS) {
    return { ...prepared, phase: { kind: 'waitingForPlayers' } };
  }

  const czarId = chooseCzar(prepared, ctx.random);
  const draw = drawCards(prepared.black, 1, ctx.random);
  const [blackCard] = draw.cards;
  if (!blackCard) throw new Error('Não há cartas pretas para começar a rodada');

  const number = prepared.roundNumber + 1;
  return {
    ...prepared,
    black: draw.pile,
    roundNumber: number,
    lastCzarId: czarId,
    phase: {
      kind: 'playing',
      round: {
        number,
        czarId,
        blackCard,
        participants: eligible.filter((player) => player.id !== czarId).map((p) => p.id),
        submissions: [],
      },
      deadline: deadlineFrom(ctx.now, prepared.settings.playTimeLimitSec),
    },
  };
}

/**
 * Cancela a rodada em andamento (ex.: o Czar caiu) e começa outra.
 * As cartas jogadas voltam para a mão de quem as jogou.
 */
export function restartRound(state: GameState, ctx: ActionContext): GameState {
  const { phase } = state;
  if (phase.kind !== 'playing' && phase.kind !== 'judging') return beginRound(state, ctx);

  const players = state.players.map((player) => {
    const submission = phase.round.submissions.find((s) => s.playerId === player.id);
    return submission ? { ...player, hand: [...submission.cards, ...player.hand] } : player;
  });

  return beginRound(
    { ...state, players, black: discardCards(state.black, [phase.round.blackCard]) },
    ctx,
  );
}

/** Passa para o julgamento quando todos os participantes conectados já jogaram. */
export function advanceIfEveryoneSubmitted(state: GameState, ctx: ActionContext): GameState {
  const { phase } = state;
  if (phase.kind !== 'playing') return state;

  const submitted = new Set(phase.round.submissions.map((s) => s.playerId));
  const pending = phase.round.participants.filter((id) => {
    const player = state.players.find((p) => p.id === id);
    return player?.connected === true && !submitted.has(id);
  });

  return pending.length === 0 ? startJudging(state, ctx) : state;
}

/** Embaralha as respostas e abre o julgamento. Sem respostas, reinicia a rodada. */
export function startJudging(state: GameState, ctx: ActionContext): GameState {
  const { phase } = state;
  if (phase.kind !== 'playing') return state;
  if (phase.round.submissions.length === 0) return restartRound(state, ctx);

  return {
    ...state,
    phase: {
      kind: 'judging',
      round: phase.round,
      order: shuffle(
        phase.round.submissions.map((s) => s.playerId),
        ctx.random,
      ),
      revealedCount: 0,
      deadline: deadlineFrom(ctx.now, state.settings.judgeTimeLimitSec),
    },
  };
}

/** Dá o ponto ao vencedor, descarta as cartas da rodada e verifica o fim de jogo. */
export function finishRound(state: GameState, winnerId: PlayerId, ctx: ActionContext): GameState {
  const { phase } = state;
  if (phase.kind !== 'judging') return state;

  const { round, order } = phase;
  const players = state.players.map((p) => (p.id === winnerId ? { ...p, score: p.score + 1 } : p));
  const winner = players.find((p) => p.id === winnerId);
  const reachedGoal = winner !== undefined && winner.score >= state.settings.pointsToWin;

  const finished = refillHands(
    {
      ...state,
      players,
      lastRoundWinnerId: winnerId,
      black: discardCards(state.black, [round.blackCard]),
      white: discardCards(
        state.white,
        round.submissions.flatMap((s) => s.cards),
      ),
    },
    ctx.random,
  );

  return {
    ...finished,
    phase: { kind: reachedGoal ? 'gameOver' : 'roundOver', round, order, winnerId },
  };
}

/** Completa a mão de todos os jogadores ativos até HAND_SIZE cartas (RJ-07). */
export function refillHands(state: GameState, random: RandomSource): GameState {
  let white = state.white;
  const players = state.players.map((player): Player => {
    if (player.status !== 'active') return player;
    const draw = drawCards(white, HAND_SIZE - player.hand.length, random);
    white = draw.pile;
    return draw.cards.length > 0 ? { ...player, hand: [...player.hand, ...draw.cards] } : player;
  });
  return { ...state, players, white };
}

function activateWaitingPlayers(state: GameState): GameState {
  const players = state.players.map((player): Player =>
    player.status === 'waiting' && player.connected ? { ...player, status: 'active' } : player,
  );
  return { ...state, players };
}
