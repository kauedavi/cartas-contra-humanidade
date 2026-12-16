import type { Skin } from '@cah/customization';
import type { CardId, PlayerId } from '@cah/engine';
import type { RandomSource, Result } from '@cah/game-kit';
import type { HostTransport, PeerId } from '@cah/net';
import {
  createRateLimiter,
  encodeMessage,
  isDevCommand,
  parseClientMessage,
  WRONG_GAME,
  type ChatMessage,
  type HostCommand,
  type HostMessage,
  type GameView,
  type HostSession,
  type IntentError,
  type JoinRejection,
  type PlayerIdentity,
  type SessionSnapshot,
} from '@cah/protocol';
import type { GameAdapter, PlayerSummary } from './game-adapter';
import { DEFAULT_TIMING, createPhaseTimers, type HostTiming } from './phase-timers';
import { createPresenceRelay } from './presence-relay';
import { createRegistry } from './registry';
import { createSkinSync } from './skin-sync';
import { createSocialRelay } from './social-relay';

export interface GameHostOptions<State, Action> {
  readonly transport: HostTransport;
  /** O jogo da sala (ex.: `cahGame({ decks })`): liga o anfitrião ao motor de regras. */
  readonly game: GameAdapter<State, Action>;
  /** O próprio anfitrião também joga. */
  readonly host: { readonly playerId: PlayerId; readonly name: string; readonly skin?: Skin };
  /** Migração (RF-07): começa a partir do que quem assumiu a sala sabia da partida. */
  readonly restore?: RestorePoint;
  readonly timing?: Partial<HostTiming>;
  /** Sala de admin: aceita as ferramentas de teste (`DevCommand`, como dar cartas). */
  readonly devTools?: boolean;
  readonly random?: RandomSource;
  readonly now?: () => number;
}

/** O que o jogador que assume a sala (RF-07) leva da sessão antiga para o novo anfitrião. */
export interface RestorePoint {
  /** A última visão da partida que ele recebeu (placar, jogadores, regras e a mão dele). */
  readonly view: GameView;
  readonly skins: Readonly<Record<PlayerId, Skin>>;
  readonly chat: readonly ChatMessage[];
}

const RATE_LIMIT = { capacity: 30, refillPerSecond: 15 };
/** Skins são grandes (podem ter foto): poucas trocas seguidas, depois uma a cada 4 s. */
const SKIN_RATE_LIMIT = { capacity: 4, refillPerSecond: 0.25 };

/**
 * Cria o "servidor" da partida no navegador do anfitrião.
 * Devolve a sessão do próprio anfitrião (que também é um jogador).
 */
export function createGameHost<State, Action>(
  options: GameHostOptions<State, Action>,
): HostSession {
  const { transport, game } = options;
  const hostId = options.host.playerId;
  const now = options.now ?? Date.now;
  const random = options.random ?? Math.random;
  const timing = { ...DEFAULT_TIMING, ...options.timing };

  const registry = createRegistry();
  const limiter = createRateLimiter(RATE_LIMIT, now);
  const skinLimiter = createRateLimiter(SKIN_RATE_LIMIT, now);
  const removalTimers = new Map<PlayerId, ReturnType<typeof setTimeout>>();
  const listeners = new Set<() => void>();
  const timers = createPhaseTimers<State, Action>(
    (action) => {
      // Se o motor recusar (relógio adiantado), reagenda pelo estado atual.
      if (!dispatch(action).ok) timers.sync(state);
    },
    (current) => game.nextTimer(current, timing, now()),
    now,
  );

  const presence = createPresenceRelay({
    send: (peer, message) => send(peer, message),
    attached: () => registry.attached(),
  });
  const skins = createSkinSync({
    send: (peer, message) => send(peer, message),
    attached: () => registry.attached(),
    onChange: () => refreshSnapshot(),
  });
  const social = createSocialRelay({
    send: (peer, message) => send(peer, message),
    attached: () => registry.attached(),
    now,
    nameOf: (playerId) => findPlayer(playerId)?.name ?? null,
  });

  let closed = false;
  let lastError: IntentError | null = null;
  let state = initialState();
  /**
   * Depois de uma migração: jogadores que ainda não voltaram. Deles ainda não sabemos o
   * token (o primeiro a se apresentar com o id fica com o lugar) nem a mão.
   */
  const returning = new Set(
    options.restore
      ? players()
          .filter((p) => p.id !== hostId)
          .map((p) => p.id)
      : [],
  );
  let snapshot = buildSnapshot();
  if (options.restore) resumeFrom(options.restore);
  if (options.host.skin) skins.update(hostId, options.host.skin);

  // ─── Estado ──────────────────────────────────────────────────────────────

  function initialState(): State {
    if (options.restore) {
      if (options.restore.view.playerId !== hostId) {
        throw new Error('A visão restaurada precisa ser a do novo anfitrião');
      }
      return game.restore(options.restore.view, random);
    }
    const result = game.apply(game.create(), game.actions.addPlayer(hostId, options.host.name), {
      now: now(),
      random,
    });
    if (!result.ok) throw new Error(`Nome do anfitrião inválido: ${result.error}`);
    return result.state;
  }

  /** Retoma skins e chat da sala; no lobby, quem não voltar a tempo perde o lugar. */
  function resumeFrom(restore: RestorePoint): void {
    for (const [playerId, skin] of Object.entries(restore.skins)) {
      if (returning.has(playerId)) skins.update(playerId, skin);
    }
    social.restoreHistory(restore.chat);
    if (game.isInLobby(state)) {
      for (const playerId of returning) scheduleLobbyRemoval(playerId);
    }
  }

  function players(): readonly PlayerSummary[] {
    return game.players(state);
  }

  function findPlayer(playerId: PlayerId): PlayerSummary | undefined {
    return players().find((p) => p.id === playerId);
  }

  /** Aplica a ação no motor; se o estado mudou, avisa todo mundo. */
  function dispatch(action: Action): Result<State, IntentError> {
    const result = game.apply(state, action, { now: now(), random });
    if (result.ok && result.state !== state) {
      const wasInLobby = game.isInLobby(state);
      state = result.state;
      if (!wasInLobby && game.isInLobby(state)) scheduleAbsentRemovals();
      for (const [playerId, peer] of registry.attached()) sendView(playerId, peer);
      timers.sync(state);
      refreshSnapshot();
    }
    return result;
  }

  function buildSnapshot(): SessionSnapshot {
    return {
      status: closed ? 'closed' : 'connected',
      playerId: hostId,
      roomCode: transport.roomCode,
      isHost: true,
      hostId,
      view: game.viewFor(state, hostId),
      skins: skins.all(),
      clockOffsetMs: 0,
      lastError,
      rejection: null,
      closeReason: closed ? 'left' : null,
    };
  }

  function refreshSnapshot(): void {
    snapshot = buildSnapshot();
    for (const listener of [...listeners]) listener();
  }

  /**
   * Executa uma ação do próprio anfitrião e registra o erro, se houver.
   * `null` = jogada ou comando de outro jogo (recusado como `wrong-game`).
   */
  function runLocal(action: Action | null): void {
    if (closed) return;
    lastError = null;
    const result = action === null ? null : dispatch(action);
    if (!result?.ok) lastError = result?.error ?? WRONG_GAME;
    if (lastError !== null || snapshot.lastError !== null) refreshSnapshot();
  }

  // ─── Envio ───────────────────────────────────────────────────────────────

  function send(peer: PeerId, message: HostMessage): void {
    transport.send(peer, encodeMessage(message));
  }

  function sendView(playerId: PlayerId, peer: PeerId): void {
    send(peer, { type: 'state', view: game.viewFor(state, playerId), hostNow: now() });
  }

  function reject(peer: PeerId, reason: JoinRejection): void {
    send(peer, { type: 'rejected', reason });
    transport.disconnect(peer);
  }

  // ─── Entrada, reconexão e saída ─────────────────────────────────────────

  function handleHello(peer: PeerId, identity: PlayerIdentity, hand: readonly CardId[]): void {
    if (registry.playerOf(peer)) return; // esta conexão já se identificou

    if (registry.has(identity.playerId)) {
      if (!registry.tokenMatches(identity.playerId, identity.token)) reject(peer, 'bad-token');
      else attach(identity.playerId, peer);
      return;
    }

    // Volta depois da migração: o lugar é dele, e ele conta qual era a mão.
    if (returning.has(identity.playerId)) {
      registry.register(identity.playerId, identity.token);
      attach(identity.playerId, peer, hand);
      return;
    }

    // Jogador que perdeu as credenciais (fechou a aba) volta pelo nome, se estava desconectado.
    const reclaimable = players().find(
      (p) =>
        !p.connected &&
        (registry.has(p.id) || returning.has(p.id)) &&
        p.name.toLowerCase() === identity.name.trim().toLowerCase(),
    );
    if (reclaimable) {
      registry.register(reclaimable.id, identity.token);
      attach(reclaimable.id, peer);
      return;
    }

    const result = dispatch(game.actions.addPlayer(identity.playerId, identity.name));
    if (!result.ok) {
      reject(peer, toRejection(result.error));
      return;
    }
    registry.register(identity.playerId, identity.token);
    attach(identity.playerId, peer);
  }

  function attach(playerId: PlayerId, peer: PeerId, hand: readonly CardId[] = []): void {
    clearTimeout(removalTimers.get(playerId));
    removalTimers.delete(playerId);
    // A mão volta antes de marcar a conexão, que pode começar uma rodada (e dar cartas).
    if (returning.delete(playerId)) {
      const restoreHand = game.actions.restoreHand(playerId, hand);
      if (restoreHand) dispatch(restoreHand);
    }

    const previous = registry.attach(playerId, peer);
    if (previous) reject(previous, 'replaced');

    send(peer, { type: 'welcome', playerId, hostId, game: game.kindOf(state) });
    skins.sendAllTo(peer);
    presence.sendAllTo(peer, playerId);
    social.sendHistoryTo(peer);
    const before = state;
    dispatch(game.actions.setConnected(playerId, true));
    if (state === before) sendView(playerId, peer); // sem mudança, o dispatch não enviou a visão
  }

  function handleDisconnect(peer: PeerId): void {
    limiter.forget(peer);
    skinLimiter.forget(peer);
    const playerId = registry.detach(peer);
    if (!playerId) return;
    dispatch(game.actions.setConnected(playerId, false));

    if (game.isInLobby(state)) scheduleLobbyRemoval(playerId);
  }

  /**
   * De volta ao lobby: quem caiu durante a partida (o lugar ficou guardado) ganha o mesmo prazo
   * de quem cai no lobby. Sem isso, viraria um "fantasma" ocupando vaga na sala para sempre.
   */
  function scheduleAbsentRemovals(): void {
    for (const player of players()) {
      if (!player.connected && !removalTimers.has(player.id)) scheduleLobbyRemoval(player.id);
    }
  }

  /** No lobby, quem não volta em `lobbyGraceMs` perde o lugar. */
  function scheduleLobbyRemoval(playerId: PlayerId): void {
    const timer = setTimeout(() => {
      removalTimers.delete(playerId);
      const player = findPlayer(playerId);
      if (player && !player.connected && game.isInLobby(state)) removePlayer(playerId);
    }, timing.lobbyGraceMs);
    removalTimers.set(playerId, timer);
  }

  function removePlayer(playerId: PlayerId): void {
    if (playerId === hostId) return;
    clearTimeout(removalTimers.get(playerId));
    removalTimers.delete(playerId);
    returning.delete(playerId);
    const peer = registry.forget(playerId); // antes do disconnect, para não virar "queda"
    if (peer) transport.disconnect(peer);
    dispatch(game.actions.removePlayer(playerId));
    skins.forget(playerId);
    presence.forget(playerId);
    social.forget(playerId);
  }

  // ─── Mensagens dos jogadores ────────────────────────────────────────────

  transport.onMessage((peer, data) => {
    if (closed || !limiter.allow(peer)) return;

    const parsed = parseClientMessage(data);
    if (!parsed.ok) {
      if (parsed.reason === 'version-mismatch') reject(peer, 'version-mismatch');
      return;
    }

    const { message } = parsed;
    if (message.type === 'hello') return handleHello(peer, message.identity, message.hand ?? []);

    const playerId = registry.playerOf(peer);
    if (!playerId) return; // precisa se identificar antes

    if (message.type === 'leave') return removePlayer(playerId);
    if (message.type === 'presence') return presence.update(playerId, message.presence);
    if (message.type === 'chat') return void social.chat(playerId, message.text);
    if (message.type === 'emote') return void social.emote(playerId, message.emote, message.aim);
    if (message.type === 'setSkin') {
      if (skinLimiter.allow(peer)) skins.update(playerId, message.skin);
      return;
    }

    const action = game.fromIntent(playerId, message.intent);
    if (!action) return send(peer, { type: 'intentRejected', error: WRONG_GAME });
    const result = dispatch(action);
    if (!result.ok) send(peer, { type: 'intentRejected', error: result.error });
  });

  transport.onDisconnect((peer) => !closed && handleDisconnect(peer));

  // ─── Sessão do anfitrião ────────────────────────────────────────────────

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    send: (intent) => runLocal(game.fromIntent(hostId, intent)),
    setPresence(next) {
      if (!closed) presence.update(hostId, next);
    },
    readPresence: () => presence.all(),
    sendChat: (text) => (closed ? 'offline' : social.chat(hostId, text)),
    sendEmote: (emote, aim) => (closed ? 'offline' : social.emote(hostId, emote, aim)),
    getChat: social.getChat,
    subscribeChat: social.subscribeChat,
    onEmote: social.onEmote,
    setSkin(skin) {
      if (!closed) skins.update(hostId, skin);
    },
    command(command: HostCommand) {
      if (isDevCommand(command) && !options.devTools) return;
      if (command.type === 'kick') {
        const peer = registry.peerOf(command.playerId);
        if (peer) send(peer, { type: 'rejected', reason: 'kicked' });
        removePlayer(command.playerId);
        return;
      }
      runLocal(game.fromCommand(command));
    },
    leave() {
      if (closed) return;
      closed = true;
      timers.dispose();
      for (const timer of removalTimers.values()) clearTimeout(timer);
      transport.close();
      refreshSnapshot();
    },
  };
}

function toRejection(error: IntentError): JoinRejection {
  switch (error) {
    case 'room-full':
    case 'name-taken':
    case 'invalid-name':
      return error;
    default:
      return 'invalid-identity';
  }
}
