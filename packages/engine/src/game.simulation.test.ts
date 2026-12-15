/**
 * Simula partidas inteiras com eventos aleatórios (quedas, prazos, entradas e saídas)
 * e confere, a cada passo, as regras que nunca podem ser quebradas.
 */
import { describe, expect, it } from 'vitest';
import type { GameAction } from './actions';
import { applyAction } from './game';
import { createSeededRandom, shuffle, type RandomSource } from '@cah/game-kit';
import { HAND_SIZE, HAND_SWAP_INTERVALS, MAX_PLAYERS } from './settings';
import type { GameState } from './state';
import { TEST_DECK, countCards, lobbyWith } from './testing/fixtures';

const TOTAL = { black: TEST_DECK.black.length, white: TEST_DECK.white.length };
const MAX_STEPS = 3000;

/** Escolhe a próxima ação: a jogada "normal" da fase ou, às vezes, um evento aleatório. */
function nextAction(state: GameState, random: RandomSource, step: number): GameAction {
  const chaos = random();
  const someone = state.players[Math.floor(random() * state.players.length)];

  if (chaos < 0.05 && someone) {
    return { type: 'setConnected', playerId: someone.id, connected: !someone.connected };
  }
  if (chaos < 0.07) return { type: 'timeout' };
  if (chaos < 0.08 && state.players.length < MAX_PLAYERS) {
    return { type: 'addPlayer', playerId: `n${step}`, name: `Novo ${step}` };
  }
  if (chaos < 0.085 && someone) return { type: 'removePlayer', playerId: someone.id };
  if (chaos < 0.1 && someone) {
    const cardIds = someone.hand.slice(0, 1 + Math.floor(random() * 3)).map((c) => c.id);
    return { type: 'rebootHand', playerId: someone.id, cardIds };
  }
  if (chaos < 0.12 && someone) {
    const cardIds = someone.hand.slice(0, 1 + Math.floor(random() * 4)).map((c) => c.id);
    return { type: 'swapHand', playerId: someone.id, cardIds };
  }

  const { phase } = state;
  switch (phase.kind) {
    case 'playing': {
      const pending = phase.round.participants.find(
        (id) => !phase.round.submissions.some((s) => s.playerId === id),
      );
      const player = state.players.find((p) => p.id === pending);
      if (!player) return { type: 'timeout' };
      const cardIds = shuffle(player.hand, random)
        .slice(0, phase.round.blackCard.pick)
        .map((c) => c.id);
      return { type: 'playCards', playerId: player.id, cardIds };
    }
    case 'judging': {
      const answerIndex = Math.floor(random() * phase.order.length);
      if (phase.round.czarId === null) {
        const voter = phase.round.participants.find(
          (id) => !phase.votes.some((v) => v.voterId === id),
        );
        return voter ? { type: 'vote', playerId: voter, answerIndex } : { type: 'timeout' };
      }
      return phase.revealedCount < phase.order.length
        ? { type: 'revealNext', playerId: phase.round.czarId }
        : { type: 'chooseWinner', playerId: phase.round.czarId, answerIndex };
    }
    case 'roundOver':
      return { type: 'startNextRound' };
    case 'waitingForPlayers': {
      const offline = state.players.find((p) => !p.connected);
      return offline
        ? { type: 'setConnected', playerId: offline.id, connected: true }
        : { type: 'addPlayer', playerId: `n${step}`, name: `Novo ${step}` };
    }
    case 'lobby':
    case 'gameOver':
      return { type: 'startGame' };
  }
}

function checkInvariants(state: GameState): void {
  if (state.phase.kind === 'lobby') return;
  const players = state.players.filter((p) => p.status === 'active');

  // Nenhuma carta some nem é duplicada (descontando as mãos de quem saiu, que vão ao descarte).
  expect(countCards(state)).toEqual(TOTAL);
  // Ninguém tem mais cartas do que o tamanho da mão.
  expect(players.every((p) => p.hand.length <= HAND_SIZE)).toBe(true);
  // Pontuação nunca é negativa e nunca passa da meta.
  expect(state.players.every((p) => p.score >= 0)).toBe(true);
  expect(state.players.every((p) => p.score <= state.settings.pointsToWin)).toBe(true);

  const { phase } = state;
  if (phase.kind === 'playing' || phase.kind === 'judging') {
    // O Czar nunca joga cartas.
    expect(phase.round.submissions.some((s) => s.playerId === phase.round.czarId!)).toBe(false);
    // Cada resposta tem a quantidade de cartas pedida.
    expect(phase.round.submissions.every((s) => s.cards.length <= phase.round.blackCard.pick)).toBe(
      true,
    );
  }
}

describe('simulação de partidas', () => {
  it.each(Array.from({ length: 30 }, (_, i) => i + 1))(
    'semente %i: regras se mantêm e a partida termina',
    (seed) => {
      const random = createSeededRandom(seed);
      // Sementes pares jogam "Deus Está Morto"; todas com "Reiniciar o Universo" e "Trocar cartas".
      let state = lobbyWith(3 + (seed % 8), {
        pointsToWin: 5,
        ruleStyle: seed % 2 === 0 ? 'godIsDead' : 'standard',
        houseRules: {
          rebootTheUniverse: true,
          handSwap: { enabled: true, everyRounds: HAND_SWAP_INTERVALS[seed % 3]! },
        },
      });
      let finished = false;

      for (let step = 0; step < MAX_STEPS && !finished; step++) {
        const action = nextAction(state, random, step);
        const result = applyAction(state, action, { now: step * 10_000, random });
        if (result.ok) state = result.state;
        checkInvariants(state);
        finished = state.phase.kind === 'gameOver';
      }

      expect(finished).toBe(true);
    },
  );
});
