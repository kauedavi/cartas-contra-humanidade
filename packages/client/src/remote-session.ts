import { skinForSharing, type Skin } from '@cah/customization';
import type { PlayerId } from '@cah/engine';
import type { ClientTransport, CloseReason, ConnectionStatus } from '@cah/net';
import {
  createSocialFeed,
  createSocialLimits,
  encodeMessage,
  parseHostMessage,
  type ClientMessage,
  type GameSession,
  type HostMessage,
  type Presence,
  type PlayerIdentity,
  type SessionCloseReason,
  type SessionSnapshot,
  type SocialSendResult,
} from '@cah/protocol';

/** Chave do limite de frequência local (só existe um remetente: este jogador). */
const SELF = 'self';

export interface RemoteSessionOptions {
  readonly transport: ClientTransport;
  readonly roomCode: string;
  readonly identity: PlayerIdentity;
  /** Aparência do boneco, enviada ao anfitrião a cada entrada. */
  readonly skin?: Skin;
  /** Chamado quando o anfitrião nos devolve outro id (jogador recuperado pelo nome). */
  readonly onIdentityChange?: (playerId: PlayerId) => void;
  readonly now?: () => number;
}

/**
 * Sessão de um jogador conectado a um anfitrião em outro navegador.
 * Identifica-se ao conectar (e a cada reconexão) e mantém a visão da partida atualizada.
 */
export function createRemoteSession(options: RemoteSessionOptions): GameSession {
  const { transport, roomCode } = options;
  const now = options.now ?? Date.now;
  const listeners = new Set<() => void>();
  let identity = options.identity;
  let skin = options.skin ? skinForSharing(options.skin) : null;
  let others: Readonly<Record<PlayerId, Presence>> = {};
  let ownPresence: Presence | null = null;
  const social = createSocialFeed();
  const limits = createSocialLimits(now);

  let snapshot: SessionSnapshot = {
    status: 'connecting',
    playerId: identity.playerId,
    roomCode,
    isHost: false,
    hostId: null,
    view: null,
    skins: {},
    clockOffsetMs: 0,
    lastError: null,
    rejection: null,
    closeReason: null,
  };

  const isFinished = () => snapshot.status === 'rejected' || snapshot.status === 'closed';

  function update(patch: Partial<SessionSnapshot>): void {
    snapshot = { ...snapshot, ...patch };
    for (const listener of [...listeners]) listener();
  }

  function sendMessage(message: ClientMessage): void {
    transport.send(encodeMessage(message));
  }

  function handleStatus(status: ConnectionStatus): void {
    if (isFinished()) return;
    switch (status) {
      case 'connecting':
        return;
      case 'connected':
        // Só fica "connected" quando o anfitrião responder com "welcome". A mão vai junto:
        // se quem responder for um anfitrião novo (migração), é assim que ele a conhece.
        sendMessage({ type: 'hello', identity, hand: snapshot.view?.hand.map((card) => card.id) });
        return;
      case 'reconnecting':
        update({ status: 'reconnecting' });
        return;
      case 'closed':
        update({ status: 'closed', closeReason: toCloseReason(transport.closeReason) });
        return;
    }
  }

  function handleMessage(message: HostMessage): void {
    switch (message.type) {
      case 'welcome':
        if (message.playerId !== identity.playerId) {
          identity = { ...identity, playerId: message.playerId };
          options.onIdentityChange?.(message.playerId);
        }
        update({ status: 'connected', playerId: message.playerId, hostId: message.hostId });
        // A cada (re)entrada: o anfitrião pode ser outro ou ter esquecido a skin.
        if (skin) sendMessage({ type: 'setSkin', skin });
        if (ownPresence) sendMessage({ type: 'presence', presence: ownPresence });
        return;
      case 'rejected':
        update({ status: 'rejected', rejection: message.reason });
        transport.close();
        return;
      case 'state':
        update({ view: message.view, clockOffsetMs: message.hostNow - now() });
        return;
      case 'intentRejected':
        update({ lastError: message.error });
        return;
      case 'presence':
        // Não chama `update`: presença muda demais para re-renderizar a interface.
        others = { ...others, [message.playerId]: message.presence };
        return;
      case 'skin':
        update({ skins: { ...snapshot.skins, [message.playerId]: message.skin } });
        return;
      case 'chat':
        social.addChat(message.message);
        return;
      case 'chatHistory':
        social.replaceChat(message.messages);
        return;
      case 'emote': {
        const { playerId, emote, aim } = message;
        social.emitEmote({ playerId, emote, aim });
        return;
      }
    }
  }

  transport.onStatusChange(handleStatus);
  transport.onMessage((data) => {
    if (isFinished()) return;
    const parsed = parseHostMessage(data);
    if (parsed.ok) {
      handleMessage(parsed.message);
    } else if (parsed.reason === 'version-mismatch') {
      update({ status: 'rejected', rejection: 'version-mismatch' });
      transport.close();
    }
  });
  handleStatus(transport.status); // o transporte pode já estar conectado

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    send(intent) {
      if (snapshot.status !== 'connected') return;
      if (snapshot.lastError) update({ lastError: null });
      sendMessage({ type: 'intent', intent });
    },
    setPresence(presence) {
      ownPresence = presence;
      if (snapshot.status === 'connected') sendMessage({ type: 'presence', presence });
    },
    readPresence: () => others,
    sendChat(text): SocialSendResult {
      if (snapshot.status !== 'connected') return 'offline';
      const check = limits.checkChat(SELF, text);
      if (!check.ok) return check.reason;
      sendMessage({ type: 'chat', text: check.text });
      return 'sent';
    },
    sendEmote(emote, aim): SocialSendResult {
      if (snapshot.status !== 'connected') return 'offline';
      if (!limits.allowEmote(SELF)) return 'too-fast';
      sendMessage({ type: 'emote', emote, aim });
      return 'sent';
    },
    getChat: social.getChat,
    subscribeChat: social.subscribeChat,
    onEmote: social.onEmote,
    setSkin(next) {
      skin = skinForSharing(next);
      if (snapshot.status === 'connected') sendMessage({ type: 'setSkin', skin });
    },
    leave() {
      if (isFinished()) return;
      sendMessage({ type: 'leave' });
      update({ status: 'closed', closeReason: 'left' });
      transport.close();
    },
  };
}

function toCloseReason(reason: CloseReason | null): SessionCloseReason {
  switch (reason) {
    case 'room-not-found':
    case 'server-unreachable':
    case 'host-unreachable':
    case 'unsupported':
      return reason;
    case 'closed-by-client':
      return 'left';
    case 'connection-lost':
    case null:
      return 'connection-lost';
  }
}
