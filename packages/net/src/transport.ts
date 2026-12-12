/** Identificador de uma conexão (muda a cada reconexão; não é o id do jogador). */
export type PeerId = string;

/** Função para cancelar uma inscrição de evento. */
export type Unsubscribe = () => void;

/**
 * Lado do ANFITRIÃO: aceita conexões de vários jogadores.
 *
 * O resto do jogo depende só desta interface, nunca do PeerJS diretamente.
 * Assim dá para trocar de biblioteca, ou testar com a rede em memória.
 */
export interface HostTransport {
  /** Código que os amigos digitam para entrar (ex.: "KX7PQ"). */
  readonly roomCode: string;
  send(peer: PeerId, data: unknown): void;
  /** Encerra a conexão com um jogador (ex.: expulso ou rejeitado). */
  disconnect(peer: PeerId): void;
  onConnect(handler: (peer: PeerId) => void): Unsubscribe;
  onDisconnect(handler: (peer: PeerId) => void): Unsubscribe;
  onMessage(handler: (peer: PeerId, data: unknown) => void): Unsubscribe;
  /** Fecha a sala. */
  close(): void;
}

/**
 * - `connecting`: primeira tentativa de conexão.
 * - `connected`: conectado ao anfitrião.
 * - `reconnecting`: a conexão caiu e estamos tentando voltar.
 * - `closed`: desistimos (veja `closeReason`).
 */
export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'closed';

export type CloseReason =
  /** Não existe sala com esse código (ou o anfitrião já saiu antes de entrarmos). */
  | 'room-not-found'
  /** Perdemos a conexão e não conseguimos voltar a tempo. */
  | 'connection-lost'
  /** Nós mesmos fechamos (saímos da sala ou fomos rejeitados). */
  | 'closed-by-client'
  /** O navegador não suporta WebRTC. */
  | 'unsupported';

/** Lado do JOGADOR: uma conexão com o anfitrião, com reconexão automática. */
export interface ClientTransport {
  readonly status: ConnectionStatus;
  readonly closeReason: CloseReason | null;
  send(data: unknown): void;
  onMessage(handler: (data: unknown) => void): Unsubscribe;
  onStatusChange(handler: (status: ConnectionStatus) => void): Unsubscribe;
  close(): void;
}
