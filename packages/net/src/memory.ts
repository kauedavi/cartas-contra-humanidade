import { createEmitter } from './emitter';
import type {
  ClientTransport,
  CloseReason,
  ConnectionStatus,
  HostTransport,
  PeerId,
} from './transport';

/**
 * Rede falsa, em memória e síncrona, para testes: mesmo contrato do PeerJS,
 * sem internet e sem navegador. Permite simular quedas e reconexões.
 */
export interface MemoryNetwork {
  createHost(roomCode?: string): HostTransport;
  connect(roomCode: string): MemoryClientTransport;
  /**
   * Simula o anfitrião sumindo sem fechar a sala (aba travou, Wi-Fi caiu): os jogadores
   * ficam tentando reconectar e o código fica livre para outro anfitrião (migração).
   */
  crashHost(roomCode: string): void;
}

export interface MemoryClientTransport extends ClientTransport {
  /** Simula a queda da conexão (Wi-Fi caiu). */
  simulateDrop(): void;
  /** Simula a volta da conexão (com uma nova conexão, como na vida real). */
  simulateReconnect(): void;
}

interface ClientEnd {
  deliver(data: unknown): void;
  hostGone(): void;
  hostDropped(): void;
}

export function createMemoryNetwork(): MemoryNetwork {
  const hosts = new Map<string, ReturnType<typeof createMemoryHost>>();
  let nextPeer = 0;
  const newPeerId = (): PeerId => `peer-${++nextPeer}`;

  function createMemoryHost(roomCode: string) {
    const clients = new Map<PeerId, ClientEnd>();
    const connected = createEmitter<[PeerId]>();
    const disconnected = createEmitter<[PeerId]>();
    const received = createEmitter<[PeerId, unknown]>();

    const transport: HostTransport = {
      roomCode,
      send: (peer, data) => clients.get(peer)?.deliver(data),
      disconnect(peer) {
        const client = clients.get(peer);
        if (!client) return;
        clients.delete(peer);
        client.hostDropped();
        disconnected.emit(peer);
      },
      onConnect: connected.on,
      onDisconnect: disconnected.on,
      onMessage: received.on,
      close() {
        hosts.delete(roomCode);
        for (const client of clients.values()) client.hostGone();
        clients.clear();
      },
    };

    return {
      transport,
      crash() {
        hosts.delete(roomCode);
        for (const client of clients.values()) client.hostDropped();
        clients.clear();
      },
      attach(peer: PeerId, client: ClientEnd) {
        clients.set(peer, client);
        connected.emit(peer);
      },
      detach(peer: PeerId) {
        if (clients.delete(peer)) disconnected.emit(peer);
      },
      receive: (peer: PeerId, data: unknown) => clients.has(peer) && received.emit(peer, data),
    };
  }

  function connect(roomCode: string): MemoryClientTransport {
    const messages = createEmitter<[unknown]>();
    const statusChanges = createEmitter<[ConnectionStatus]>();
    let status: ConnectionStatus = 'connecting';
    let closeReason: CloseReason | null = null;
    let peer: PeerId | null = null;

    const setStatus = (next: ConnectionStatus) => {
      if (status === next) return;
      status = next;
      statusChanges.emit(next);
    };
    const close = (reason: CloseReason) => {
      if (status === 'closed') return;
      if (peer) hosts.get(roomCode)?.detach(peer);
      peer = null;
      closeReason = reason;
      setStatus('closed');
    };
    const end: ClientEnd = {
      deliver: (data) => messages.emit(data),
      hostGone: () => close('connection-lost'),
      hostDropped: () => {
        peer = null;
        setStatus('reconnecting');
      },
    };
    const open = () => {
      const host = hosts.get(roomCode);
      if (!host) return close(status === 'connecting' ? 'room-not-found' : 'connection-lost');
      peer = newPeerId();
      host.attach(peer, end); // primeiro registra no anfitrião, depois avisa "conectado"
      setStatus('connected');
    };

    open();

    return {
      get status() {
        return status;
      },
      get closeReason() {
        return closeReason;
      },
      send(data) {
        if (peer) hosts.get(roomCode)?.receive(peer, data);
      },
      onMessage: messages.on,
      onStatusChange: statusChanges.on,
      close: () => close('closed-by-client'),
      simulateDrop() {
        if (!peer) return;
        hosts.get(roomCode)?.detach(peer);
        peer = null;
        setStatus('reconnecting');
      },
      simulateReconnect() {
        if (status === 'reconnecting') open();
      },
    };
  }

  return {
    createHost(roomCode = `SALA${hosts.size + 1}`) {
      const host = createMemoryHost(roomCode);
      hosts.set(roomCode, host);
      return host.transport;
    },
    connect,
    crashHost: (roomCode) => hosts.get(roomCode)?.crash(),
  };
}
