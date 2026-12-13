import { Peer, type DataConnection } from 'peerjs';
import {
  giveUpAfterMs,
  giveUpReason,
  givesUpOnMissingRoom,
  isReturning,
  type ConnectHistory,
} from './connect-policy';
import { createEmitter } from './emitter';
import type { PeerNetworkOptions } from './peer-options';
import { isPeerError, safeSend, sendPayload } from './peer-utils';
import { roomCodeToPeerId } from './room-code';
import type { ClientTransport, CloseReason, ConnectOptions, ConnectionStatus } from './transport';
import {
  HEARTBEAT_INTERVAL_MS,
  HEARTBEAT_TIMEOUT_MS,
  PONG,
  createFrameEncoder,
  createReassembler,
  isWireFrame,
  payloadOf,
} from './wire';

const RETRY_DELAY_MS = 1_500;
/** Uma tentativa sem resposta por esse tempo é abandonada e refeita. */
const ATTEMPT_TIMEOUT_MS = 10_000;

/**
 * Conecta ao anfitrião da sala `roomCode`. Se a conexão cair, tenta voltar sozinho
 * (status `reconnecting`) até desistir (status `closed`).
 */
export function connectToPeerHost(
  roomCode: string,
  options: PeerNetworkOptions = {},
  { isResuming = false }: ConnectOptions = {},
): ClientTransport {
  const hostId = roomCodeToPeerId(roomCode);
  const messages = createEmitter<[unknown]>();
  const statusChanges = createEmitter<[ConnectionStatus]>();
  const encode = createFrameEncoder();

  let status: ConnectionStatus = 'connecting';
  let closeReason: CloseReason | null = null;
  let peer: Peer | null = null;
  let conn: DataConnection | null = null;
  let history: ConnectHistory = {
    everConnected: false,
    reachedServer: false,
    roomWasMissing: false,
    isResuming,
  };
  let lastSeen = 0;
  let attemptStartedAt = Date.now();
  let troubleSince: number | null = Date.now();
  let retryTimer: ReturnType<typeof setTimeout> | undefined;

  function remember(patch: Partial<ConnectHistory>): void {
    history = { ...history, ...patch };
  }

  function setStatus(next: ConnectionStatus): void {
    if (status === next) return;
    status = next;
    statusChanges.emit(next);
  }

  function shutdown(reason: CloseReason): void {
    if (status === 'closed') return;
    closeReason = reason;
    clearTimeout(retryTimer);
    clearInterval(watchdog);
    const current = conn;
    conn = null;
    current?.close();
    peer?.destroy();
    setStatus('closed');
    messages.clear();
    statusChanges.clear();
  }

  function ensurePeer(): Peer {
    if (peer && !peer.destroyed) {
      if (peer.disconnected) peer.reconnect();
      return peer;
    }
    const created = new Peer(options);
    created.on('open', () => remember({ reachedServer: true }));
    created.on('error', (error) => {
      if (isPeerError(error, 'browser-incompatible')) return shutdown('unsupported');
      if (isPeerError(error, 'peer-unavailable')) {
        remember({ roomWasMissing: true });
        if (givesUpOnMissingRoom(history)) return shutdown('room-not-found');
      }
      // Já conectado: erros do servidor de sinalização NÃO afetam o canal direto com o
      // anfitrião. Quedas reais do canal são detectadas pelo 'close' e pelo heartbeat.
      if (status !== 'connected') connectionLost();
    });
    // Perdeu o servidor de sinalização: tenta voltar com calma (só é preciso para reconectar).
    created.on('disconnected', () => {
      setTimeout(() => {
        if (status !== 'closed' && !created.destroyed && created.disconnected) created.reconnect();
      }, RETRY_DELAY_MS);
    });
    peer = created;
    return created;
  }

  function attempt(): void {
    if (status === 'closed') return;
    attemptStartedAt = Date.now();
    const current = ensurePeer();
    if (current.open) openConnection(current);
    else current.once('open', () => openConnection(current));
  }

  function openConnection(owner: Peer): void {
    if (status === 'closed' || owner !== peer) return;
    const previous = conn;
    conn = null;
    previous?.close();

    const created = owner.connect(hostId, { reliable: true, serialization: 'json' });
    const reassemble = createReassembler(); // fatias não atravessam conexões
    conn = created;
    created.on('open', () => {
      if (conn !== created) return;
      remember({ everConnected: true });
      troubleSince = null;
      lastSeen = Date.now();
      setStatus('connected');
    });
    created.on('data', (data) => {
      if (conn !== created || !isWireFrame(data)) return;
      lastSeen = Date.now();
      if (data.k === 'ping') return safeSend(created, PONG);
      const payload = payloadOf(data, reassemble);
      if (payload.complete) messages.emit(payload.data);
    });
    created.on('close', () => conn === created && connectionLost());
    created.on('error', () => conn === created && connectionLost());
  }

  function connectionLost(): void {
    if (status === 'closed') return;
    const current = conn;
    conn = null;
    current?.close();

    troubleSince ??= Date.now();
    if (Date.now() - troubleSince > giveUpAfterMs(history)) {
      shutdown(giveUpReason(history));
      return;
    }
    if (isReturning(history)) setStatus('reconnecting');
    clearTimeout(retryTimer);
    retryTimer = setTimeout(attempt, RETRY_DELAY_MS);
  }

  // Vigia: conexão muda (sem ping do anfitrião) ou tentativa travada.
  const watchdog = setInterval(() => {
    const now = Date.now();
    const silent = status === 'connected' && now - lastSeen > HEARTBEAT_TIMEOUT_MS;
    const stuck = status !== 'connected' && now - attemptStartedAt > ATTEMPT_TIMEOUT_MS;
    if (silent || stuck) connectionLost();
  }, HEARTBEAT_INTERVAL_MS);

  if (typeof RTCPeerConnection === 'undefined') shutdown('unsupported');
  else attempt();

  return {
    get status() {
      return status;
    },
    get closeReason() {
      return closeReason;
    },
    send(data) {
      if (conn && status === 'connected') sendPayload(conn, encode, data);
    },
    onMessage: messages.on,
    onStatusChange: statusChanges.on,
    close: () => shutdown('closed-by-client'),
  };
}
