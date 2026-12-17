import {
  DEFAULT_UNO_SETTINGS,
  applyUnoAction,
  createUnoGame,
  getUnoPlayerView,
  nextEffectExpiry,
  restoreUnoGame,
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
 * Na migração (RU-24), a mão em andamento é remontada e cada um recupera a sua ao voltar.
 */
export function unoGame({ settings = DEFAULT_UNO_SETTINGS }: UnoGameOptions = {}): GameAdapter<
  UnoGameState,
  UnoAction
> {
  return {
    kindOf: () => 'uno',
    create: () => createUnoGame(settings),
    restore,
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
      restoreHand: (playerId, cardIds) => ({ type: 'restoreHand', playerId, cardIds }),
    },
  };
}

/**
 * O próximo evento automático: o fim do Telescópio (`expireEffects`) ou o estouro do prazo da vez
 * (`timeout`), o que vier antes; e a próxima mão depois do resultado (`startNextHand`).
 */
function nextTimer(
  state: UnoGameState,
  timing: HostTiming,
  now: number,
): TimerPlan<UnoAction> | null {
  const { phase } = state;
  if (phase.kind === 'handOver') {
    return {
      key: `handOver:${state.handNumber}`,
      at: now + timing.roundResultMs,
      action: { type: 'startNextHand' },
    };
  }
  if (phase.kind !== 'turn') return null;

  const expiry = nextEffectExpiry(state);
  if (expiry !== null && (phase.deadline === null || expiry <= phase.deadline)) {
    return {
      key: `effect:${state.handNumber}:${expiry}`,
      at: expiry,
      action: { type: 'expireEffects' },
    };
  }
  if (phase.deadline === null) return null;
  return {
    // A vez muda de dono (ou o prazo muda) a cada jogada: a chave muda junto.
    key: `turn:${state.handNumber}:${phase.currentId}:${phase.deadline}`,
    at: phase.deadline,
    action: { type: 'timeout' },
  };
}

function fromIntent(playerId: PlayerId, intent: PlayerIntent): UnoAction | null {
  if (intent.game !== 'uno') return null;
  switch (intent.type) {
    case 'playCard':
      return {
        type: 'playCard',
        playerId,
        cardId: intent.cardId,
        color: intent.color,
        targetId: intent.targetId,
        chainIds: intent.chainIds,
        giftIds: intent.giftIds,
      };
    case 'drawCard':
      return { type: 'drawCard', playerId };
    case 'passTurn':
      return { type: 'passTurn', playerId };
    case 'callLastCard':
      return { type: 'callLastCard', playerId };
    case 'catchLastCard':
      return { type: 'catchLastCard', playerId, targetId: intent.targetId };
    case 'challengeDrawFour':
      return { type: 'challengeDrawFour', playerId };
  }
}

function fromCommand(command: GameCommand): UnoAction | null {
  switch (command.type) {
    case 'updateSettings':
      return command.game === 'uno' ? { type: 'updateSettings', settings: command.settings } : null;
    case 'selectGame':
    case 'stackBlackCard':
      return null; // trocar de jogo é com `roomGame`; o SUN não tem cartas pretas
    case 'grantCard':
    case 'startGame':
    case 'resetToLobby':
      return command;
  }
}

/** Migração (RF-07, seção 4.4): remonta a partida a partir da visão de quem assumiu. */
function restore(view: GameView, random: RandomSource): UnoGameState {
  if (view.game !== 'uno') throw new Error('A visão restaurada não é de uma partida de SUN');
  return restoreUnoGame(view, random);
}
