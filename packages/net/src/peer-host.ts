import { Peer, type DataConnection } from 'peerjs';
import { createEmitter } from './emitter';
import type { PeerNetworkOptions } from './peer-options';
import { isPeerError, safeClose, safeSend, sendPayload } from './peer-utils';
import { generateRoomCode, roomCodeToPeerId } from './room-code';
import type { HostTransport, PeerId } from './transport';
import {
  HEARTBEAT_INTERVAL_MS,
  HEARTBEAT_TIMEOUT_MS,
  PING,
  PONG,
  createFrameEncoder,
  createReassembler,
  isWireFrame,
  payloadOf,
} from './wire';

const MAX_ROOM_CODE_ATTEMPTS = 5;
const SIGNALING_RETRY_MS = 3_000;

/**
 * Cria a sala: registra um id baseado no código da sala no servidor de sinalização
 * do PeerJS e passa a aceitar conexões. Se o código já existir, sorteia outro.
 */
export async function createPeerHost(options: PeerNetworkOptions = {}): Promise<HostTransport> {
  for (let attempt = 1; ; attempt++) {
    const roomCode = generateRoomCode();
    try {
      const peer = await openPeer(roomCodeToPeerId(roomCode), options);
      return wrapHostPeer(peer, roomCode);
    } catch (error) {
      if (!isPeerError(error, 'unavailable-id') || attempt >= MAX_ROOM_CODE_ATTEMPTS) throw error;
    }
  }
}

function openPeer(id: string, options: PeerNetworkOptions): Promise<Peer> {
  return new Promise((resolve, reject) => {
    const peer = new Peer(id, options);
    const cleanup = () => {
      peer.off('open', onOpen);
      peer.off('error', onError);
    };
    const onOpen = () => {
      cleanup();
      resolve(peer);
    };
    const onError = (error: unknown) => {
      cleanup();
      peer.destroy();
      reject(error instanceof Error ? error : new Error(String(error)));
    };
    peer.on('open', onOpen);
    peer.on('error', onError);
  });
}

interface Connection {
  readonly conn: DataConnection;
  readonly encode: ReturnType<typeof createFrameEncoder>;
  readonly reassemble: ReturnType<typeof createReassembler>;
  lastSeen: number;
}

function wrapHostPeer(peer: Peer, roomCode: string): HostTransport {
  const connections = new Map<PeerId, Connection>();
  const connected = createEmitter<[PeerId]>();
  const disconnected = createEmitter<[PeerId]>();
  const received = createEmitter<[PeerId, unknown]>();

  function drop(id: PeerId): void {
    const entry = connections.get(id);
    if (!entry) return;
    connections.delete(id);
    safeClose(entry.conn);
    disconnected.emit(id);
  }

  peer.on('connection', (conn) => {
    const id = conn.connectionId;
    conn.on('open', () => {
      connections.set(id, {
        conn,
        encode: createFrameEncoder(),
        reassemble: createReassembler(),
        lastSeen: Date.now(),
      });
      connected.emit(id);
    });
    conn.on('data', (data) => {
      const entry = connections.get(id);
      if (!entry || !isWireFrame(data)) return;
      entry.lastSeen = Date.now();
      if (data.k === 'ping') return safeSend(conn, PONG);
      const payload = payloadOf(data, entry.reassemble);
      if (payload.complete) received.emit(id, payload.data);
    });
    conn.on('close', () => drop(id));
    conn.on('error', () => drop(id));
  });

  // Perder o servidor de sinalização não derruba quem já está conectado,
  // mas impede novas entradas: reconecta para continuar recebendo jogadores.
  // Tenta de novo a cada poucos segundos enquanto o servidor estiver fora.
  peer.on('disconnected', () => {
    setTimeout(() => {
      if (!peer.destroyed && peer.disconnected) peer.reconnect();
    }, SIGNALING_RETRY_MS);
  });
  peer.on('error', (error) => console.warn('[net] erro no anfitrião:', error.type));

  // Sinal de vida: envia ping e derruba quem ficou mudo (queda "silenciosa" de Wi-Fi).
  const heartbeat = setInterval(() => {
    const now = Date.now();
    for (const [id, entry] of connections) {
      if (now - entry.lastSeen > HEARTBEAT_TIMEOUT_MS) drop(id);
      else safeSend(entry.conn, PING);
    }
  }, HEARTBEAT_INTERVAL_MS);

  return {
    roomCode,
    send(id, data) {
      const entry = connections.get(id);
      if (entry) sendPayload(entry.conn, entry.encode, data);
    },
    disconnect: drop,
    onConnect: connected.on,
    onDisconnect: disconnected.on,
    onMessage: received.on,
    close() {
      clearInterval(heartbeat);
      for (const emitter of [connected, disconnected, received]) emitter.clear();
      for (const { conn } of connections.values()) safeClose(conn);
      connections.clear();
      peer.destroy();
    },
  };
}
