import {
  DEFAULT_UNO_SETTINGS,
  applyUnoAction,
  createUnoGame,
  getUnoPlayerView,
  type UnoAction,
  type UnoGameState,
  type UnoSettings,
} from '@cah/engine-uno';
import type { PlayerId } from '@cah/engine';
import type { RandomSource } from '@cah/game-kit';
import type { GameView, PlayerIntent } from '@cah/protocol';
import type { GameAdapter, GameCommand } from '../game-adapter';
import type { HostTiming, TimerPlan } from '../phase-timers';

export interface UnoGameOptions {
  /** Regras iniciais da sala; sem elas, valem as padrão do motor. */
  readonly settings?: UnoSettings;
}

/**
 * Adaptador do SUN para o anfitrião genérico.
 *
 * Quem cai é pulado pelo próprio motor (RU-21); quem cai na própria vez ganha um prazo curto
 * (RU-22), que vira o `timeout` agendado aqui. Quem entra no meio assiste até a próxima mão (RU-20).
 */
export function unoGame({ settings = DEFAULT_UNO_SETTINGS }: UnoGameOptions = {}): GameAdapter<
  UnoGameState,
  UnoAction
> {
  return {
    kindOf: () => 'uno',
    create: () => createUnoGame(settings),
    restore: restoreToLobby,
    apply: applyUnoAction,
    viewFor: (state, playerId) => ({ ...getUnoPlayerView(state, playerId), game: 'uno' }),
    players: (state) => state.players,
    isInLobby: (state) => state.phase.kind === 'lobby',
    nextTimer,
    fromIntent,
    fromCommand,
    actions: {
      addPlayer: (playerId, name) => ({ type: 'addPlayer', playerId, name }),
      removePlayer: (playerId) => ({ type: 'removePlayer', playerId }),
      setConnected: (playerId, connected) => ({ type: 'setConnected', playerId, connected }),
      // Ainda não há como reconstruir as mãos (seção 4.4, etapa U6): a sala volta ao lobby.
      restoreHand: () => null,
    },
  };
}

/** Estouro do prazo da vez (`timeout`) e próxima mão depois do resultado (`startNextHand`). */
function nextTimer(
  state: UnoGameState,
  timing: HostTiming,
  now: number,
): TimerPlan<UnoAction> | null {
  const { phase } = state;
  if (phase.kind === 'turn' && phase.deadline !== null) {
    return {
      // A vez muda de dono (ou o prazo muda) a cada jogada: a chave muda junto.
      key: `turn:${state.handNumber}:${phase.currentId}:${phase.deadline}`,
      at: phase.deadline,
      action: { type: 'timeout' },
    };
  }
  if (phase.kind === 'handOver') {
    return {
      key: `handOver:${state.handNumber}`,
      at: now + timing.roundResultMs,
      action: { type: 'startNextHand' },
    };
  }
  return null;
}

function fromIntent(playerId: PlayerId, intent: PlayerIntent): UnoAction | null {
  if (intent.game !== 'uno') return null;
  switch (intent.type) {
    case 'playCard':
      return { type: 'playCard', playerId, cardId: intent.cardId, color: intent.color };
    case 'drawCard':
      return { type: 'drawCard', playerId };
    case 'passTurn':
      return { type: 'passTurn', playerId };
    case 'callLastCard':
      return { type: 'callLastCard', playerId };
    case 'catchLastCard':
      return { type: 'catchLastCard', playerId, targetId: intent.targetId };
  }
}

function fromCommand(command: GameCommand): UnoAction | null {
  switch (command.type) {
    case 'updateSettings':
      return command.game === 'uno' ? { type: 'updateSettings', settings: command.settings } : null;
    case 'selectGame':
      return null; // trocar de jogo é com o adaptador da sala (`roomGame`)
    default:
      return command;
  }
}

/**
 * Migração (RF-07) sem as mãos: a sala volta ao lobby com os mesmos jogadores e regras.
 * Quem ainda não voltou fica como desconectado e perde o lugar se não voltar a tempo.
 */
function restoreToLobby(view: GameView, random: RandomSource): UnoGameState {
  if (view.game !== 'uno') throw new Error('A visão restaurada não é de uma partida de SUN');
  // No lobby, entrar e cair não dependem do relógio: qualquer horário serve.
  const ctx = { now: 0, random };
  let state = createUnoGame(view.settings);
  for (const player of view.players) {
    const actions: UnoAction[] = [{ type: 'addPlayer', playerId: player.id, name: player.name }];
    if (player.id !== view.playerId) {
      actions.push({ type: 'setConnected', playerId: player.id, connected: false });
    }
    for (const action of actions) {
      const result = applyUnoAction(state, action, ctx);
      if (result.ok) state = result.state;
    }
  }
  return state;
}
