import { discardCards, drawCards } from '../pile';
import { isEligible, type Player } from '../players';
import { shuffle } from '../random';
import { MIN_PLAYERS, deadlineFrom } from '../settings';
import type { ActionContext, GameState } from '../state';
import { chooseCzar } from './czar';
import { refillHands } from './hands';
import { closeVotingIfDone } from './vote';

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

  const hasCzar = prepared.settings.ruleStyle === 'standard';
  const czarId = hasCzar ? chooseCzar(prepared, ctx.random) : null;
  const draw = drawCards(prepared.black, 1, ctx.random);
  const [blackCard] = draw.cards;
  if (!blackCard) throw new Error('Não há cartas pretas para começar a rodada');

  const number = prepared.roundNumber + 1;
  return {
    ...prepared,
    black: draw.pile,
    roundNumber: number,
    lastCzarId: czarId ?? prepared.lastCzarId,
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

/**
 * Embaralha as respostas e abre o julgamento. Sem respostas, reinicia a rodada.
 * Sem Czar ("Deus Está Morto"), todas as respostas já aparecem abertas para a votação.
 */
export function startJudging(state: GameState, ctx: ActionContext): GameState {
  const { phase } = state;
  if (phase.kind !== 'playing') return state;
  if (phase.round.submissions.length === 0) return restartRound(state, ctx);

  const order = shuffle(
    phase.round.submissions.map((s) => s.playerId),
    ctx.random,
  );
  const judging: GameState = {
    ...state,
    phase: {
      kind: 'judging',
      round: phase.round,
      order,
      revealedCount: phase.round.czarId === null ? order.length : 0,
      deadline: deadlineFrom(ctx.now, state.settings.judgeTimeLimitSec),
      votes: [],
    },
  };
  return phase.round.czarId === null ? closeVotingIfDone(judging, ctx) : judging;
}

function activateWaitingPlayers(state: GameState): GameState {
  const players = state.players.map((player): Player =>
    player.status === 'waiting' && player.connected ? { ...player, status: 'active' } : player,
  );
  return { ...state, players };
}
