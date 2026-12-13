import type { Skin } from '@cah/customization';
import {
  applyAction,
  createGame,
  findPlayer,
  getPlayerView,
  restoreGame,
  type ActionResult,
  type CardId,
  type Deck,
  type GameAction,
  type GameError,
  type GameSettings,
  type GameState,
  type PlayerId,
  type PlayerView,
  type RandomSource,
} from '@cah/engine';
import type { HostTransport, PeerId } from '@cah/net';
import {
  createRateLimiter,
  encodeMessage,
  parseClientMessage,
  type ChatMessage,
  type HostCommand,
  type HostMessage,
  type HostSession,
  type JoinRejection,
  type PlayerIdentity,
  type PlayerIntent,
  type SessionSnapshot,
} from '@cah/protocol';
import { DEFAULT_TIMING, createPhaseTimers, type HostTiming } from './phase-timers';
import { createPresenceRelay } from './presence-relay';
import { createRegistry } from './registry';
import { createSkinSync } from './skin-sync';
import { createSocialRelay } from './social-relay';

export interface GameHostOptions {
  readonly transport: HostTransport;
  readonly decks: readonly Deck[];
  /** O próprio anfitrião também joga. */
  readonly host: { readonly playerId: PlayerId; readonly name: string; readonly skin?: Skin };
  readonly settings?: GameSettings;
  /** Migração (RF-07): começa a partir do que quem assumiu a sala sabia da partida. */
  readonly restore?: RestorePoint;
  readonly timing?: Partial<HostTiming>;
  readonly random?: RandomSource;
  readonly now?: () => number;
}

/** O que o jogador que assume a sala (RF-07) leva da sessão antiga para o novo anfitrião. */
export interface RestorePoint {
  /** A última visão da partida que ele recebeu (placar, jogadores, regras e a mão dele). */
  readonly view: PlayerView;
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
export function createGameHost(options: GameHostOptions): HostSession {
  const { transport } = options;
  const hostId = options.host.playerId;
  const now = options.now ?? Date.now;
  const random = options.random ?? Math.random;
  const timing = { ...DEFAULT_TIMING, ...options.timing };

  const registry = createRegistry();
  const limiter = createRateLimiter(RATE_LIMIT, now);
  const skinLimiter = createRateLimiter(SKIN_RATE_LIMIT, now);
  const removalTimers = new Map<PlayerId, ReturnType<typeof setTimeout>>();
  const listeners = new Set<() => void>();
  const timers = createPhaseTimers(
    (action) => {
      // Se o motor recusar (relógio adiantado), reagenda pelo estado atual.
      if (!dispatch(action).ok) timers.sync(state);
    },
    timing,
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
    nameOf: (playerId) => findPlayer(state.players, playerId)?.name ?? null,
  });

  let closed = false;
  let lastError: GameError | null = null;
  let state = initialState();
  /**
   * Depois de uma migração: jogadores que ainda não voltaram. Deles ainda não sabemos o
   * token (o primeiro a se apresentar com o id fica com o lugar) nem a mão.
   */
  const returning = new Set(
    options.restore ? state.players.filter((p) => p.id !== hostId).map((p) => p.id) : [],
  );
  let snapshot = buildSnapshot();
  if (options.restore) resumeFrom(options.restore);
  if (options.host.skin) skins.update(hostId, options.host.skin);

  // ─── Estado ──────────────────────────────────────────────────────────────

  function initialState(): GameState {
    if (options.restore) {
      if (options.restore.view.playerId !== hostId) {
        throw new Error('A visão restaurada precisa ser a do novo anfitrião');
      }
      return restoreGame(options.decks, options.restore.view, random);
    }
    const result = applyAction(
      createGame(options.decks, options.settings),
      { type: 'addPlayer', playerId: hostId, name: options.host.name },
      { now: now(), random },
    );
    if (!result.ok) throw new Error(`Nome do anfitrião inválido: ${result.error}`);
    return result.state;
  }

  /** Retoma skins e chat da sala; no lobby, quem não voltar a tempo perde o lugar. */
  function resumeFrom(restore: RestorePoint): void {
    for (const [playerId, skin] of Object.entries(restore.skins)) {
      if (returning.has(playerId)) skins.update(playerId, skin);
    }
    social.restoreHistory(restore.chat);
    if (state.phase.kind === 'lobby') {
      for (const playerId of returning) scheduleLobbyRemoval(playerId);
    }
  }

  /** Aplica a ação no motor; se o estado mudou, avisa todo mundo. */
  function dispatch(action: GameAction): ActionResult {
    const result = applyAction(state, action, { now: now(), random });
    if (result.ok && result.state !== state) {
      const wasInLobby = state.phase.kind === 'lobby';
      state = result.state;
      if (!wasInLobby && state.phase.kind === 'lobby') scheduleAbsentRemovals();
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
      view: getPlayerView(state, hostId),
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

  /** Executa uma ação do próprio anfitrião e registra o erro, se houver. */
  function runLocal(action: GameAction): void {
    if (closed) return;
    lastError = null;
    const result = dispatch(action);
    if (!result.ok) lastError = result.error;
    if (!result.ok || snapshot.lastError !== null) refreshSnapshot();
  }

  // ─── Envio ───────────────────────────────────────────────────────────────

  function send(peer: PeerId, message: HostMessage): void {
    transport.send(peer, encodeMessage(message));
  }

  function sendView(playerId: PlayerId, peer: PeerId): void {
    send(peer, { type: 'state', view: getPlayerView(state, playerId), hostNow: now() });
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
    const reclaimable = state.players.find(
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

    const result = dispatch({
      type: 'addPlayer',
      playerId: identity.playerId,
      name: identity.name,
    });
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
    if (returning.delete(playerId)) dispatch({ type: 'restoreHand', playerId, cardIds: hand });

    const previous = registry.attach(playerId, peer);
    if (previous) reject(previous, 'replaced');

    send(peer, { type: 'welcome', playerId, hostId });
    skins.sendAllTo(peer);
    presence.sendAllTo(peer, playerId);
    social.sendHistoryTo(peer);
    const before = state;
    dispatch({ type: 'setConnected', playerId, connected: true });
    if (state === before) sendView(playerId, peer); // sem mudança, o dispatch não enviou a visão
  }

  function handleDisconnect(peer: PeerId): void {
    limiter.forget(peer);
    skinLimiter.forget(peer);
    const playerId = registry.detach(peer);
    if (!playerId) return;
    dispatch({ type: 'setConnected', playerId, connected: false });

    if (state.phase.kind === 'lobby') scheduleLobbyRemoval(playerId);
  }

  /**
   * De volta ao lobby: quem caiu durante a partida (o lugar ficou guardado) ganha o mesmo prazo
   * de quem cai no lobby. Sem isso, viraria um "fantasma" ocupando vaga na sala para sempre.
   */
  function scheduleAbsentRemovals(): void {
    for (const player of state.players) {
      if (!player.connected && !removalTimers.has(player.id)) scheduleLobbyRemoval(player.id);
    }
  }

  /** No lobby, quem não volta em `lobbyGraceMs` perde o lugar. */
  function scheduleLobbyRemoval(playerId: PlayerId): void {
    const timer = setTimeout(() => {
      removalTimers.delete(playerId);
      const player = findPlayer(state.players, playerId);
      if (player && !player.connected && state.phase.kind === 'lobby') removePlayer(playerId);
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
    dispatch({ type: 'removePlayer', playerId });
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

    const result = dispatch(intentToAction(playerId, message.intent));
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
    send: (intent) => runLocal(intentToAction(hostId, intent)),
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
      if (command.type === 'kick') {
        const peer = registry.peerOf(command.playerId);
        if (peer) send(peer, { type: 'rejected', reason: 'kicked' });
        removePlayer(command.playerId);
        return;
      }
      runLocal(command);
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

function intentToAction(playerId: PlayerId, intent: PlayerIntent): GameAction {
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
  }
}

function toRejection(error: GameError): JoinRejection {
  switch (error) {
    case 'room-full':
    case 'name-taken':
    case 'invalid-name':
      return error;
    default:
      return 'invalid-identity';
  }
}
