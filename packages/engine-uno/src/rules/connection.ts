import { involvesPlayer } from '../effects';
import { findPlayer, updatePlayer, type PlayerId } from '../players';
import { fail, ok, type UnoActionResult } from '../result';
import { DISCONNECTED_TURN_GRACE_MS, deadlineFrom } from '../settings';
import type { ActionContext, UnoGameState, UnoTurn } from '../state';
import { passToNext } from './handoff';
import { settle } from './pause';
import { turnOrder, withoutPenalty } from './turn';

/**
 * Queda ou volta de conexão. Mão e pontos são preservados.
 *
 * - Quem cai fora da própria vez é pulado quando ela chegar (RU-21).
 * - Quem cai na própria vez tem uma folga curta para voltar; depois o `timeout` pula a vez (RU-22).
 * - Quem volta na própria vez ganha um prazo novo.
 */
export function setConnected(
  state: UnoGameState,
  playerId: PlayerId,
  connected: boolean,
  ctx: ActionContext,
): UnoActionResult {
  const player = findPlayer(state.players, playerId);
  if (!player) return fail('player-not-found');
  if (player.connected === connected) return ok(state);

  const updated: UnoGameState = {
    ...state,
    players: updatePlayer(state.players, playerId, (p) => ({ ...p, connected })),
  };
  const { phase } = updated;
  if (phase.kind !== 'turn' || phase.currentId !== playerId) return ok(settle(updated, ctx));

  const deadline = connected
    ? deadlineFrom(ctx.now, state.settings.turnSeconds)
    : earliest(phase.deadline, ctx.now + DISCONNECTED_TURN_GRACE_MS);
  return ok(settle({ ...updated, phase: { ...phase, deadline } }, ctx));
}

/**
 * Saída definitiva. Se era a vez dele, ela passa ao próximo (sem o acúmulo, que é perdoado).
 * As cartas dele vão para baixo do descarte, para nenhuma carta sumir, e os efeitos dos pacotes
 * ligados a ele saem da mesa (menos o Apagão Solar, que continua escondendo a cor).
 */
export function removePlayer(
  state: UnoGameState,
  playerId: PlayerId,
  ctx: ActionContext,
): UnoActionResult {
  const player = findPlayer(state.players, playerId);
  if (!player) return fail('player-not-found');

  const departed = passTurnIfCurrent(
    {
      ...state,
      players: updatePlayer(state.players, playerId, (p) => ({ ...p, connected: false })),
    },
    playerId,
    ctx,
  );

  return ok(
    settle(
      withoutEffectsOf(
        {
          ...departed,
          players: departed.players.filter((p) => p.id !== playerId),
          pile: { ...departed.pile, discardPile: [...player.hand, ...departed.pile.discardPile] },
        },
        playerId,
      ),
      ctx,
    ),
  );
}

function withoutEffectsOf(state: UnoGameState, playerId: PlayerId): UnoGameState {
  const clean = (turn: UnoTurn): UnoTurn => ({
    ...turn,
    effects: turn.effects.filter(
      (effect) => effect.kind === 'blackout' || !involvesPlayer(effect, playerId),
    ),
  });
  const { phase } = state;
  if (phase.kind === 'turn') return { ...state, phase: clean(phase) };
  if (phase.kind === 'waitingForPlayers' && phase.paused !== null) {
    return { ...state, phase: { ...phase, paused: clean(phase.paused) } };
  }
  return state;
}

function passTurnIfCurrent(
  state: UnoGameState,
  playerId: PlayerId,
  ctx: ActionContext,
): UnoGameState {
  const { phase } = state;
  if (phase.kind !== 'turn' || phase.currentId !== playerId) return state;
  // Sem ninguém para receber a vez, quem decide é o `settle` (pausa ou mão nova).
  if (turnOrder(state).length === 0) return state;
  return passToNext(state, withoutPenalty(phase), ctx);
}

function earliest(deadline: number | null, limit: number): number {
  return deadline === null ? limit : Math.min(deadline, limit);
}
