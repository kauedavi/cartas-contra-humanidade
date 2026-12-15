import type { Deck } from '@cah/engine';
import { fail, ok, type ActionContext, type Result } from '@cah/game-kit';
import { WRONG_GAME, type GameKind, type IntentError } from '@cah/protocol';
import type { GameAdapter, PlayerSummary } from '../game-adapter';
import type { HostTiming } from '../phase-timers';
import { cahGame } from './cah';
import { unoGame } from './uno';

/**
 * A partida da sala, de qualquer jogo, junto com o adaptador que sabe lidar com ela.
 * O tipo do estado de cada jogo fica escondido: só dá para usá-lo através do próprio adaptador.
 */
export interface RoomGame {
  use<R>(fn: <S, A>(adapter: GameAdapter<S, A>, state: S) => R): R;
}

/** Ação da sala: roda no jogo que estiver ativo quando for aplicada. */
export type RoomAction = (game: RoomGame, ctx: ActionContext) => Result<RoomGame, IntentError>;

/** Um adaptador de qualquer jogo (com o tipo escondido, como em `RoomGame`). */
interface AnyAdapter {
  use<R>(fn: <S, A>(adapter: GameAdapter<S, A>) => R): R;
}

const anyAdapter = <S, A>(adapter: GameAdapter<S, A>): AnyAdapter => ({ use: (fn) => fn(adapter) });

const running = <S, A>(adapter: GameAdapter<S, A>, state: S): RoomGame => ({
  use: (fn) => fn(adapter, state),
});

export interface RoomGameOptions {
  /** Pacotes de cartas do CAH. */
  readonly decks: readonly Deck[];
  /** Jogo com que a sala começa. */
  readonly initial?: GameKind;
}

/**
 * Adaptador da sala: roda o jogo escolhido e deixa o anfitrião trocar de jogo no lobby
 * (comando `selectGame`), sem ninguém precisar sair da sala. Os jogadores continuam os mesmos;
 * as regras voltam às padrão do jogo novo.
 */
export function roomGame({
  decks,
  initial = 'cah',
}: RoomGameOptions): GameAdapter<RoomGame, RoomAction> {
  const catalog: Readonly<Record<GameKind, AnyAdapter>> = {
    cah: anyAdapter(cahGame({ decks })),
    uno: anyAdapter(unoGame()),
  };

  const selectGame =
    (kind: GameKind): RoomAction =>
    (game, ctx) =>
      game.use((adapter, state) => {
        if (adapter.kindOf(state) === kind) return ok(game);
        if (!adapter.isInLobby(state)) return fail('wrong-phase');
        return catalog[kind].use((next) => seat(next, adapter.players(state), ctx));
      });

  return {
    kindOf: (game) => game.use((adapter, state) => adapter.kindOf(state)),
    create: () => catalog[initial].use((adapter) => running(adapter, adapter.create())),
    restore: (view, random) =>
      catalog[view.game].use((adapter) => running(adapter, adapter.restore(view, random))),
    apply: (game, action, ctx) => action(game, ctx),
    viewFor: (game, playerId) => game.use((adapter, state) => adapter.viewFor(state, playerId)),
    players: (game) => game.use((adapter, state) => adapter.players(state)),
    isInLobby: (game) => game.use((adapter, state) => adapter.isInLobby(state)),
    nextTimer: (game, timing, now) =>
      game.use((adapter, state) => {
        const plan = adapter.nextTimer(state, timing, now);
        if (!plan) return null;
        const key = `${adapter.kindOf(state)}:${plan.key}`;
        return { key, at: plan.at, action: timerAction(plan.key, timing) };
      }),
    fromIntent: (playerId, intent) => lift((adapter) => adapter.fromIntent(playerId, intent)),
    fromCommand: (command) =>
      command.type === 'selectGame'
        ? selectGame(command.game)
        : lift((adapter) => adapter.fromCommand(command)),
    actions: {
      addPlayer: (playerId, name) => lift((adapter) => adapter.actions.addPlayer(playerId, name)),
      removePlayer: (playerId) => lift((adapter) => adapter.actions.removePlayer(playerId)),
      setConnected: (playerId, connected) =>
        lift((adapter) => adapter.actions.setConnected(playerId, connected)),
      restoreHand: (playerId, cardIds) =>
        lift((adapter) => adapter.actions.restoreHand(playerId, cardIds), 'ignore'),
    },
  };
}

/**
 * Ação do jogo ativo, montada na hora de aplicar (o jogo pode ter mudado desde que ela foi criada).
 * Se o jogo não tem essa ação: `wrong-game`, ou nada acontece com `ifMissing = 'ignore'`.
 */
function lift(
  build: <S, A>(adapter: GameAdapter<S, A>) => A | null,
  ifMissing: 'wrong-game' | 'ignore' = 'wrong-game',
): RoomAction {
  return (game, ctx) =>
    game.use((adapter, state) => {
      const action = build(adapter);
      if (action === null) return ifMissing === 'ignore' ? ok(game) : fail(WRONG_GAME);
      return step(game, adapter, state, action, ctx);
    });
}

/** Aplica a ação no motor; sem mudança, devolve o mesmo `game` (o anfitrião só avisa se mudou). */
function step<S, A>(
  game: RoomGame,
  adapter: GameAdapter<S, A>,
  state: S,
  action: A,
  ctx: ActionContext,
): Result<RoomGame, IntentError> {
  const result = adapter.apply(state, action, ctx);
  if (!result.ok) return fail(result.error);
  return ok(result.state === state ? game : running(adapter, result.state));
}

/**
 * Ação automática (prazo, próxima rodada). Ela é recalculada ao disparar: se o temporizador
 * ficou velho (a partida andou), é recusada e o anfitrião reagenda pelo estado atual.
 */
function timerAction(key: string, timing: HostTiming): RoomAction {
  return (game, ctx) =>
    game.use((adapter, state) => {
      const plan = adapter.nextTimer(state, timing, ctx.now);
      if (!plan || plan.key !== key) return fail('wrong-phase');
      return step(game, adapter, state, plan.action, ctx);
    });
}

/** Partida nova do jogo `adapter`, com os mesmos jogadores (e as mesmas quedas) da anterior. */
function seat<S, A>(
  adapter: GameAdapter<S, A>,
  players: readonly PlayerSummary[],
  ctx: ActionContext,
): Result<RoomGame, IntentError> {
  let state = adapter.create();
  for (const player of players) {
    const actions = [adapter.actions.addPlayer(player.id, player.name)];
    if (!player.connected) actions.push(adapter.actions.setConnected(player.id, false));
    for (const action of actions) {
      const result = adapter.apply(state, action, ctx);
      if (!result.ok) return fail(result.error);
      state = result.state;
    }
  }
  return ok(running(adapter, state));
}
