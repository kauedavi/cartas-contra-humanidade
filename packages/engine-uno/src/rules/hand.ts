import { emptyPile, shuffle, type RandomSource } from '@cah/game-kit';
import { cardPoints, type UnoNumberCard } from '../cards';
import { findEffect } from '../effects';
import { COMET_BONUS } from '../packRules';
import { createUnoDeck } from '../packs';
import { findPlayer, isInTurnOrder, updatePlayer, type PlayerId, type UnoPlayer } from '../players';
import { fail, ok, type UnoActionResult } from '../result';
import { UNO_HAND_SIZE, UNO_MIN_PLAYERS, deadlineFrom } from '../settings';
import { CLOCKWISE, type ActionContext, type UnoGameState, type UnoTurn } from '../state';
import { playerAfter, turnOrder } from './turn';

/**
 * Começa uma mão nova: embaralha o baralho inteiro, dá 7 cartas a cada jogador conectado,
 * vira a primeira carta numérica (RU-02) e escolhe quem começa (RU-03).
 * Quem estava esperando entra agora (RU-20); quem está desconectado fica de fora desta mão.
 * Sem jogadores suficientes, a partida fica em `waitingForPlayers`.
 */
export function beginHand(state: UnoGameState, ctx: ActionContext): UnoGameState {
  const players = state.players.map((player): UnoPlayer => ({
    ...player,
    hand: [],
    calledLastCard: false,
    status: player.connected ? 'active' : 'waiting',
  }));
  const seated = players.filter(isInTurnOrder);
  if (seated.length < UNO_MIN_PLAYERS) {
    return {
      ...state,
      players,
      pile: emptyPile(),
      phase: { kind: 'waitingForPlayers', paused: null },
    };
  }

  const deck = shuffle(createUnoDeck(state.settings.packs), ctx.random);
  const hands = new Map(
    seated.map((player, i) => [player.id, deck.slice(i * UNO_HAND_SIZE, (i + 1) * UNO_HAND_SIZE)]),
  );
  const rest = deck.slice(seated.length * UNO_HAND_SIZE);
  // Simplificação de RU-02: a primeira carta nunca tem efeito, então vale a primeira numérica.
  const first = rest.find((card): card is UnoNumberCard => card.kind === 'number');
  if (!first) throw new Error('O baralho não tem carta numérica para abrir a mão');

  const dealt: UnoGameState = {
    ...state,
    players: players.map((player) => ({ ...player, hand: hands.get(player.id) ?? [] })),
    pile: { drawPile: rest.filter((card) => card !== first), discardPile: [first] },
    handNumber: state.handNumber + 1,
    placeholderHands: [],
  };

  return {
    ...dealt,
    phase: {
      kind: 'turn',
      currentId: chooseStarter(dealt, ctx.random),
      direction: CLOCKWISE,
      color: first.color,
      deadline: deadlineFrom(ctx.now, state.settings.turnSeconds),
      drawnCardId: null,
      drawPenalty: 0,
      penaltyFloor: 0,
      penaltyFrom: null,
      lastCardRisk: null,
      drawFourChallenge: null,
      lastPlay: null,
      topEffect: null,
      effects: [],
      miss: null,
    },
  };
}

/** Primeira mão: sorteado. Nas seguintes: o jogador depois de quem venceu a anterior (RU-03). */
function chooseStarter(state: UnoGameState, random: RandomSource): PlayerId {
  const winnerId = state.lastHandWinnerId;
  if (winnerId !== null && findPlayer(state.players, winnerId)) {
    return playerAfter(state, winnerId, CLOCKWISE);
  }
  const order = turnOrder(state);
  const starter = order[Math.floor(random() * order.length)];
  if (starter === undefined) throw new Error('Nenhum jogador para começar a mão');
  return starter;
}

/**
 * O jogador da vez descartou a última carta (RU-11); as compras da jogada já foram feitas. O
 * vencedor soma os pontos das cartas que sobraram com os outros (RU-12). No modo Pontos, quem
 * ficou com o Cometa (Órbita) dá 20 pontos extras ao vencedor.
 */
export function finishHand(state: UnoGameState, turn: UnoTurn): UnoGameState {
  const winnerId = turn.currentId;
  const { scoring, targetScore } = state.settings;
  const comet = findEffect(turn.effects, 'comet');
  const cometHolderId =
    scoring === 'points' &&
    comet !== undefined &&
    comet.playerId !== winnerId &&
    findPlayer(state.players, comet.playerId)
      ? comet.playerId
      : null;
  const points =
    state.players
      .flatMap((player) => player.hand)
      .reduce((sum, card) => sum + cardPoints(card), 0) +
    (cometHolderId === null ? 0 : COMET_BONUS);
  const players = updatePlayer(state.players, winnerId, (p) => ({
    ...p,
    score: p.score + points,
  }));
  const winnerScore = findPlayer(players, winnerId)?.score ?? 0;
  const isGameOver = scoring === 'singleHand' || winnerScore >= targetScore;

  return {
    ...state,
    players,
    lastHandWinnerId: winnerId,
    phase: { kind: isGameOver ? 'gameOver' : 'handOver', winnerId, points, cometHolderId },
  };
}

/** Sai da tela de resultado da mão e começa a próxima. */
export function startNextHand(state: UnoGameState, ctx: ActionContext): UnoActionResult {
  if (state.phase.kind !== 'handOver') return fail('wrong-phase');
  return ok(beginHand(state, ctx));
}
