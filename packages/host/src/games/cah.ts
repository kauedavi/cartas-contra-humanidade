import {
  applyAction,
  createGame,
  getPlayerView,
  restoreGame,
  type Deck,
  type GameAction,
  type GameSettings,
  type GameState,
  type PlayerId,
} from '@cah/engine';
import type { PlayerIntent } from '@cah/protocol';
import type { GameAdapter, GameCommand } from '../game-adapter';
import type { HostTiming, TimerPlan } from '../phase-timers';

export interface CahGameOptions {
  /** Pacotes de cartas disponíveis (o anfitrião não conhece baralhos específicos). */
  readonly decks: readonly Deck[];
  /** Regras iniciais da sala; sem elas, valem as padrão do motor. */
  readonly settings?: GameSettings;
}

/** Adaptador do Cartas Contra a Humanidade para o anfitrião genérico. */
export function cahGame({ decks, settings }: CahGameOptions): GameAdapter<GameState, GameAction> {
  return {
    kindOf: () => 'cah',
    create: () => createGame(decks, settings),
    restore: (view, random) => {
      if (view.game !== 'cah') throw new Error('A visão restaurada não é de uma partida do CAH');
      return restoreGame(decks, view, random);
    },
    apply: applyAction,
    viewFor: (state, playerId) => ({ ...getPlayerView(state, playerId), game: 'cah' }),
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

/** Estouro de prazo (`timeout`) e próxima rodada depois do resultado (`startNextRound`). */
function nextTimer(
  state: GameState,
  timing: HostTiming,
  now: number,
): TimerPlan<GameAction> | null {
  const { phase } = state;
  if ((phase.kind === 'playing' || phase.kind === 'judging') && phase.deadline !== null) {
    return {
      key: `${phase.kind}:${phase.round.number}:${phase.deadline}`,
      at: phase.deadline,
      action: { type: 'timeout' },
    };
  }
  if (phase.kind === 'roundOver') {
    return {
      key: `roundOver:${phase.round.number}`,
      at: now + timing.roundResultMs,
      action: { type: 'startNextRound' },
    };
  }
  return null;
}

function fromCommand(command: GameCommand): GameAction | null {
  switch (command.type) {
    case 'updateSettings':
      return command.game === 'cah' ? { type: 'updateSettings', settings: command.settings } : null;
    case 'selectGame':
      return null; // trocar de jogo é com o adaptador da sala (`roomGame`)
    case 'grantCard':
    case 'stackBlackCard':
    case 'startGame':
    case 'resetToLobby':
      return command;
  }
}

function fromIntent(playerId: PlayerId, intent: PlayerIntent): GameAction | null {
  if (intent.game !== 'cah') return null;
  switch (intent.type) {
    case 'playCards':
      return { type: 'playCards', playerId, cardIds: intent.cardIds };
    case 'revealNext':
      return { type: 'revealNext', playerId };
    case 'chooseWinner':
      return { type: 'chooseWinner', playerId, answerIndex: intent.answerIndex };
    case 'vote':
      return { type: 'vote', playerId, answerIndex: intent.answerIndex };
    case 'rebootHand':
      return { type: 'rebootHand', playerId, cardIds: intent.cardIds };
    case 'swapHand':
      return { type: 'swapHand', playerId, cardIds: intent.cardIds };
  }
}
