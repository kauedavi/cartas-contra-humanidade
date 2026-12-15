import { createPile, emptyPile } from '@cah/game-kit';
import { MAX_NAME_LENGTH, createPlayer, isEligible, type Player, type PlayerId } from '../players';
import { areKnownDecks, hasEnoughCards, libraryOf, selectDecks } from '../decks';
import { fail, ok, type ActionResult } from '../result';
import { MAX_PLAYERS, MIN_PLAYERS, isValidSettings, type GameSettings } from '../settings';
import { activeLibrary, type ActionContext, type GameState } from '../state';
import { beginRound } from './round';

/**
 * Entrada de um jogador. No lobby ele já fica ativo; com a partida em andamento,
 * fica esperando e entra no início da próxima rodada (RF-05).
 */
export function addPlayer(
  state: GameState,
  playerId: PlayerId,
  rawName: string,
  ctx: ActionContext,
): ActionResult {
  const name = rawName.trim().replace(/\s+/g, ' ');
  if (name.length === 0 || name.length > MAX_NAME_LENGTH) return fail('invalid-name');
  if (state.players.some((p) => p.id === playerId)) return fail('player-exists');
  if (state.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
    return fail('name-taken');
  }
  if (state.players.length >= MAX_PLAYERS) return fail('room-full');

  const inLobby = state.phase.kind === 'lobby';
  const added = {
    ...state,
    players: [...state.players, createPlayer(playerId, name, inLobby ? 'active' : 'waiting')],
  };
  return ok(added.phase.kind === 'waitingForPlayers' ? beginRound(added, ctx) : added);
}

export function updateSettings(state: GameState, settings: GameSettings): ActionResult {
  if (state.phase.kind !== 'lobby') return fail('wrong-phase');
  if (!isValidSettings(settings)) return fail('invalid-settings');
  if (!areKnownDecks(state.decks, settings.excludedDeckIds)) return fail('invalid-settings');
  const library = libraryOf(selectDecks(state.decks, settings.excludedDeckIds));
  if (!hasEnoughCards(library)) return fail('not-enough-cards');
  return ok({ ...state, settings });
}

/** Embaralha os montes e começa a primeira rodada (RJ-01, RJ-02). */
export function startGame(state: GameState, ctx: ActionContext): ActionResult {
  if (state.phase.kind !== 'lobby') return fail('wrong-phase');
  if (state.players.filter(isEligible).length < MIN_PLAYERS) return fail('not-enough-players');
  const library = activeLibrary(state);
  if (!hasEnoughCards(library)) return fail('not-enough-cards');

  return ok(
    beginRound(
      {
        ...state,
        black: createPile(library.black, ctx.random),
        white: createPile(library.white, ctx.random),
        roundNumber: 0,
        lastCzarId: null,
        lastRoundWinnerId: null,
      },
      ctx,
    ),
  );
}

/** Volta ao lobby mantendo jogadores e configurações (nova partida). */
export function resetToLobby(state: GameState): ActionResult {
  return ok({
    ...state,
    players: state.players.map((p): Player => ({
      ...p,
      score: 0,
      hand: [],
      status: 'active',
      lastHandSwapRound: null,
    })),
    phase: { kind: 'lobby' },
    black: emptyPile(),
    white: emptyPile(),
    roundNumber: 0,
    lastCzarId: null,
    lastRoundWinnerId: null,
  });
}
