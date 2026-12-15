import { emptyPile } from '@cah/game-kit';
import { MAX_NAME_LENGTH, createPlayer, type PlayerId, type UnoPlayer } from '../players';
import { fail, ok, type UnoActionResult } from '../result';
import {
  UNO_MAX_PLAYERS,
  UNO_MIN_PLAYERS,
  isValidUnoSettings,
  type UnoSettings,
} from '../settings';
import type { ActionContext, UnoGameState } from '../state';
import { beginHand } from './hand';
import { settle } from './pause';

/**
 * Entrada de um jogador. No lobby ele já fica ativo; com a partida em andamento,
 * assiste e entra no início da próxima mão (RU-20).
 */
export function addPlayer(
  state: UnoGameState,
  playerId: PlayerId,
  rawName: string,
  ctx: ActionContext,
): UnoActionResult {
  const name = rawName.trim().replace(/\s+/g, ' ');
  if (name.length === 0 || name.length > MAX_NAME_LENGTH) return fail('invalid-name');
  if (state.players.some((p) => p.id === playerId)) return fail('player-exists');
  if (state.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
    return fail('name-taken');
  }
  if (state.players.length >= UNO_MAX_PLAYERS) return fail('room-full');

  const status = state.phase.kind === 'lobby' ? 'active' : 'waiting';
  return ok(
    settle({ ...state, players: [...state.players, createPlayer(playerId, name, status)] }, ctx),
  );
}

export function updateSettings(state: UnoGameState, settings: UnoSettings): UnoActionResult {
  if (state.phase.kind !== 'lobby') return fail('wrong-phase');
  if (!isValidUnoSettings(settings)) return fail('invalid-settings');
  return ok({ ...state, settings });
}

/** Zera os pontos e começa a primeira mão (RU-01 a RU-03). */
export function startGame(state: UnoGameState, ctx: ActionContext): UnoActionResult {
  if (state.phase.kind !== 'lobby') return fail('wrong-phase');
  if (state.players.filter((p) => p.connected).length < UNO_MIN_PLAYERS) {
    return fail('not-enough-players');
  }
  return ok(
    beginHand(
      {
        ...state,
        players: state.players.map((p) => ({ ...p, score: 0 })),
        handNumber: 0,
        lastHandWinnerId: null,
      },
      ctx,
    ),
  );
}

/** Volta ao lobby mantendo jogadores e configurações (nova partida). */
export function resetToLobby(state: UnoGameState): UnoActionResult {
  return ok({
    ...state,
    players: state.players.map((p): UnoPlayer => ({
      ...p,
      score: 0,
      hand: [],
      status: 'active',
      calledLastCard: false,
    })),
    phase: { kind: 'lobby' },
    pile: emptyPile(),
    handNumber: 0,
    lastHandWinnerId: null,
  });
}
