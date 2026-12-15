/**
 * Utilitários para os testes do motor. Não são exportados pelo pacote.
 */
import { expect } from 'vitest';
import type { GameAction } from '../actions';
import type { BlackCard, Deck, Pick, WhiteCard } from '../cards';
import { applyAction } from '../game';
import type { PlayerId } from '../players';
import { createSeededRandom } from '@cah/game-kit';
import type { GameError } from '../result';
import { DEFAULT_SETTINGS, type GameSettings } from '../settings';
import { createGame, type ActionContext, type GameState, type Round } from '../state';

const black = (n: number, pick: Pick = 1): BlackCard => ({
  id: `b${n}`,
  text: pick === 1 ? `Pergunta ${n}: ___.` : `Pergunta ${n}: ${'___ '.repeat(pick).trim()}.`,
  pick,
});

const white = (n: number): WhiteCard => ({ id: `w${n}`, text: `Resposta ${n}` });

/** Baralho pequeno e previsível: 20 pretas de 1 resposta e 200 brancas. */
export const TEST_DECK: Deck = {
  id: 'test',
  name: 'Teste',
  language: 'pt-BR',
  black: Array.from({ length: 20 }, (_, i) => black(i + 1)),
  white: Array.from({ length: 200 }, (_, i) => white(i + 1)),
};

export const blackCard = black;

export function ctx(now = 0, seed = 1): ActionContext {
  return { now, random: createSeededRandom(seed) };
}

/** Aplica a ação e falha o teste se ela for recusada. */
export function act(state: GameState, action: GameAction, context = ctx()): GameState {
  const result = applyAction(state, action, context);
  if (!result.ok) throw new Error(`Ação ${action.type} recusada: ${result.error}`);
  return result.state;
}

/** Garante que a ação é recusada com o erro esperado. */
export function expectError(
  state: GameState,
  action: GameAction,
  error: GameError,
  context = ctx(),
): void {
  expect(applyAction(state, action, context)).toEqual({ ok: false, error });
}

export const playerIds = (count: number): PlayerId[] =>
  Array.from({ length: count }, (_, i) => `p${i + 1}`);

export function lobbyWith(count: number, settings: Partial<GameSettings> = {}): GameState {
  const initial = createGame([TEST_DECK], { ...DEFAULT_SETTINGS, ...settings });
  return playerIds(count).reduce(
    (state, id, i) => act(state, { type: 'addPlayer', playerId: id, name: `Jogador ${i + 1}` }),
    initial,
  );
}

/** Lobby com `count` jogadores e partida já iniciada (fase `playing`). */
export function startedGame(count: number, settings: Partial<GameSettings> = {}): GameState {
  return act(lobbyWith(count, settings), { type: 'startGame' });
}

export function currentRound(state: GameState): Round {
  const { phase } = state;
  if (phase.kind === 'lobby' || phase.kind === 'waitingForPlayers') {
    throw new Error(`Sem rodada na fase ${phase.kind}`);
  }
  return phase.round;
}

export function handOf(state: GameState, playerId: PlayerId): readonly WhiteCard[] {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) throw new Error(`Jogador ${playerId} não existe`);
  return player.hand;
}

/** Troca a carta preta da rodada atual (para testar "Escolha 2/3"). */
export function withBlackCard(state: GameState, card: BlackCard): GameState {
  const { phase } = state;
  if (phase.kind !== 'playing') throw new Error('withBlackCard exige a fase playing');
  return { ...state, phase: { ...phase, round: { ...phase.round, blackCard: card } } };
}

/** Faz os participantes conectados que ainda não jogaram jogarem as primeiras cartas da mão. */
export function playAll(state: GameState, context = ctx()): GameState {
  const round = currentRound(state);
  const submitted = new Set(round.submissions.map((s) => s.playerId));
  return round.participants
    .filter((id) => !submitted.has(id))
    .filter((id) => state.players.find((p) => p.id === id)?.connected)
    .reduce((current, playerId) => {
      if (current.phase.kind !== 'playing') return current;
      const cardIds = handOf(current, playerId)
        .slice(0, round.blackCard.pick)
        .map((c) => c.id);
      return act(current, { type: 'playCards', playerId, cardIds }, context);
    }, state);
}

/** Czar revela todas as respostas. */
export function revealAll(state: GameState): GameState {
  const { phase } = state;
  if (phase.kind !== 'judging') throw new Error('revealAll exige a fase judging');
  let current = state;
  for (let i = phase.revealedCount; i < phase.order.length; i++) {
    current = act(current, { type: 'revealNext', playerId: phase.round.czarId! });
  }
  return current;
}

/** Joga uma rodada inteira; o Czar escolhe a resposta na posição `answerIndex`. */
export function playRound(state: GameState, answerIndex = 0): GameState {
  const judging = revealAll(playAll(state));
  return act(judging, {
    type: 'chooseWinner',
    playerId: currentRound(judging).czarId!,
    answerIndex,
  });
}

/** Conta as cartas em todos os lugares: nenhuma pode sumir ou ser duplicada. */
export function countCards(state: GameState): { black: number; white: number } {
  const { phase } = state;
  const roundOpen = phase.kind === 'playing' || phase.kind === 'judging';
  const roundWhites = roundOpen ? phase.round.submissions.flatMap((s) => s.cards) : [];
  const whites = [
    ...state.white.drawPile,
    ...state.white.discardPile,
    ...state.players.flatMap((p) => p.hand),
    ...roundWhites,
  ];
  const blacks = [
    ...state.black.drawPile,
    ...state.black.discardPile,
    ...(roundOpen ? [phase.round.blackCard] : []),
  ];
  expect(new Set(whites.map((c) => c.id)).size, 'carta branca duplicada').toBe(whites.length);
  expect(new Set(blacks.map((c) => c.id)).size, 'carta preta duplicada').toBe(blacks.length);
  return { black: blacks.length, white: whites.length };
}
