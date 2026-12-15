import type { CardId, PlayerId } from '@cah/engine';
import type { ActionContext, RandomSource, Result } from '@cah/game-kit';
import type { GameKind, GameView, HostCommand, IntentError, PlayerIntent } from '@cah/protocol';
import type { HostTiming, TimerPlan } from './phase-timers';

/** O que o anfitrião precisa saber de cada jogador, em qualquer jogo. */
export interface PlayerSummary {
  readonly id: PlayerId;
  readonly name: string;
  readonly connected: boolean;
}

/** Comandos do anfitrião que viram ação do motor (`kick` é resolvido pelo próprio anfitrião). */
export type GameCommand = Exclude<HostCommand, { readonly type: 'kick' }>;

/**
 * Liga o anfitrião genérico (`createGameHost`) ao motor de um jogo.
 *
 * O anfitrião cuida do que é igual em todos os jogos (entrada, tokens, reconexão, chat, skins,
 * presença, limites de frequência); o adaptador traduz para o motor do jogo o que muda:
 * estado, ações, visões e temporizadores. `State` e `Action` são os tipos do motor.
 */
export interface GameAdapter<State, Action> {
  /** Jogo que a partida roda (enviado no `welcome`). */
  kindOf(state: State): GameKind;
  /** Partida nova, ainda sem jogadores (fase de lobby). */
  create(): State;
  /** Migração (RF-07): recria a partida a partir da visão de quem assumiu a sala. */
  restore(view: GameView, random: RandomSource): State;
  apply(state: State, action: Action, ctx: ActionContext): Result<State, IntentError>;
  /** O que este jogador pode ver (nunca a mão dos outros). */
  viewFor(state: State, playerId: PlayerId): GameView;
  players(state: State): readonly PlayerSummary[];
  isInLobby(state: State): boolean;
  /** Próxima ação automática, ou `null` se nenhuma estiver pendente. */
  nextTimer(state: State, timing: HostTiming, now: number): TimerPlan<Action> | null;
  /**
   * Converte a jogada validada de um jogador na ação do motor (o autor vem da conexão).
   * `null` = a jogada é de outro jogo (o anfitrião recusa com `wrong-game`).
   */
  fromIntent(playerId: PlayerId, intent: PlayerIntent): Action | null;
  /** Converte um comando do anfitrião; `null` = regras de outro jogo (`wrong-game`). */
  fromCommand(command: GameCommand): Action | null;
  /** Ações que o anfitrião dispara sozinho, ao lidar com entradas, quedas e migração. */
  readonly actions: {
    addPlayer(playerId: PlayerId, name: string): Action;
    removePlayer(playerId: PlayerId): Action;
    setConnected(playerId: PlayerId, connected: boolean): Action;
    /**
     * Migração: a mão que o jogador diz que tinha com o anfitrião anterior.
     * `null` = o jogo não recupera mãos (a mão do jogador fica como o anfitrião a remontou).
     */
    restoreHand(playerId: PlayerId, cardIds: readonly CardId[]): Action | null;
  };
}
