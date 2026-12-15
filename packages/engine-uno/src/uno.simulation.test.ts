/**
 * Simula partidas inteiras de SUN com eventos aleatórios (quedas, prazos, "SUN!", "Pegou!",
 * entradas e saídas) e confere, a cada passo, as regras que nunca podem ser quebradas.
 */
import { createSeededRandom, type RandomSource } from '@cah/game-kit';
import { describe, expect, it } from 'vitest';
import type { UnoAction } from './actions';
import { UNO_COLORS, UNO_DECK_SIZE, isWild, type UnoCard, type UnoColor } from './cards';
import { applyUnoAction } from './game';
import { isPlayable } from './playable';
import { UNO_MAX_PLAYERS, type UnoSettings } from './settings';
import { topCard, type UnoGameState, type UnoTurn } from './state';
import { countCards, lobbyWith } from './testing/fixtures';

const MAX_STEPS = 20_000;
const STEP_MS = 60_000;

const pick = <T>(items: readonly T[], random: RandomSource): T | undefined =>
  items[Math.floor(random() * items.length)];

function playAction(playerId: string, card: UnoCard, random: RandomSource): UnoAction {
  const color: UnoColor | undefined = isWild(card) ? pick(UNO_COLORS, random) : undefined;
  return { type: 'playCard', playerId, cardId: card.id, ...(color ? { color } : {}) };
}

/** A jogada "normal" de quem tem a vez: joga uma carta válida, ou compra, ou passa. */
function turnAction(state: UnoGameState, turn: UnoTurn, random: RandomSource): UnoAction {
  const player = state.players.find((p) => p.id === turn.currentId);
  if (!player?.connected) return { type: 'timeout' };

  if (turn.drawnCardId !== null) {
    const drawn = player.hand.find((c) => c.id === turn.drawnCardId);
    return drawn && random() < 0.7
      ? playAction(player.id, drawn, random)
      : { type: 'passTurn', playerId: player.id };
  }

  const top = topCard(state);
  const playable = player.hand.filter((c) => isPlayable(c, top, turn.color, turn.drawPenalty));
  const chosen = pick(playable, random);
  if (chosen && random() < 0.85) {
    if (player.hand.length === 2 && random() < 0.5) {
      return { type: 'callLastCard', playerId: player.id };
    }
    return playAction(player.id, chosen, random);
  }
  return { type: 'drawCard', playerId: player.id };
}

/** Escolhe a próxima ação: a jogada "normal" da fase ou, às vezes, um evento aleatório. */
function nextAction(state: UnoGameState, random: RandomSource, step: number): UnoAction {
  const chaos = random();
  const someone = pick(state.players, random);
  const { phase } = state;

  // A janela do "Pegou!" fecha na próxima jogada: metade das vezes alguém aproveita.
  if (phase.kind === 'turn' && phase.lastCardRisk !== null && someone && random() < 0.5) {
    return { type: 'catchLastCard', playerId: someone.id, targetId: phase.lastCardRisk };
  }
  if (chaos < 0.03 && someone) {
    return { type: 'setConnected', playerId: someone.id, connected: !someone.connected };
  }
  if (chaos < 0.05) return { type: 'timeout' };
  if (chaos < 0.055 && state.players.length < UNO_MAX_PLAYERS) {
    return { type: 'addPlayer', playerId: `n${step}`, name: `Novo ${step}` };
  }
  if (chaos < 0.058 && someone) return { type: 'removePlayer', playerId: someone.id };
  if (chaos < 0.08 && someone) return { type: 'callLastCard', playerId: someone.id };

  switch (phase.kind) {
    case 'turn':
      return turnAction(state, phase, random);
    case 'handOver':
      return { type: 'startNextHand' };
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

function expectedCards(state: UnoGameState): number {
  const { phase } = state;
  const noHand =
    phase.kind === 'lobby' || (phase.kind === 'waitingForPlayers' && phase.paused === null);
  return noHand ? 0 : UNO_DECK_SIZE;
}

function checkInvariants(state: UnoGameState): void {
  // As 108 cartas existem exatamente uma vez (mãos + monte + descarte) durante a mão.
  expect(countCards(state)).toBe(expectedCards(state));
  expect(state.players.every((p) => p.score >= 0)).toBe(true);

  const { phase } = state;
  if (phase.kind !== 'turn') return;

  const current = state.players.find((p) => p.id === phase.currentId);
  // O jogador da vez está na mão e conectado (ou na folga de quem caiu, com prazo marcado).
  expect(current?.status).toBe('active');
  expect(current?.connected === true || phase.deadline !== null).toBe(true);
  expect([1, -1]).toContain(phase.direction);
  expect(UNO_COLORS).toContain(phase.color);
  expect(phase.drawPenalty).toBeGreaterThanOrEqual(0);
  if (!state.settings.houseRules.stacking) expect(phase.drawPenalty).toBe(0);
  if (phase.drawnCardId !== null) {
    expect(current?.hand.some((c) => c.id === phase.drawnCardId)).toBe(true);
  }
  // Quem espera a próxima mão não tem cartas.
  expect(
    state.players.filter((p) => p.status === 'waiting').every((p) => p.hand.length === 0),
  ).toBe(true);
}

function settingsFor(seed: number): Partial<UnoSettings> {
  return {
    scoring: seed % 2 === 0 ? 'points' : 'singleHand',
    targetScore: 200,
    houseRules: { stacking: seed % 3 !== 0, drawUntilPlayable: seed % 4 < 2 },
  };
}

describe('simulação de partidas', () => {
  it.each(Array.from({ length: 40 }, (_, i) => i + 1))(
    'semente %i: regras se mantêm e a partida termina',
    (seed) => {
      const random = createSeededRandom(seed);
      let state = lobbyWith(2 + (seed % 9), settingsFor(seed));
      let finished = false;

      for (let step = 0; step < MAX_STEPS && !finished; step++) {
        const action = nextAction(state, random, step);
        const result = applyUnoAction(state, action, { now: step * STEP_MS, random });
        if (result.ok) state = result.state;
        checkInvariants(state);
        finished = state.phase.kind === 'gameOver';
      }

      expect(finished).toBe(true);
    },
  );
});
