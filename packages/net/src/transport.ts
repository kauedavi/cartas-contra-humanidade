/** Identificador de um par (navegador) na rede. */
export type PeerId = string;

/** Função para cancelar uma inscrição de evento. */
export type Unsubscribe = () => void;

/**
 * Abstração do transporte de rede. O resto do jogo depende só desta interface,
 * nunca do PeerJS diretamente. Assim é possível:
 *  - trocar de biblioteca sem mexer no jogo;
 *  - testar o anfitrião com um transporte em memória (sem rede real).
 *
 * A implementação com PeerJS é feita na etapa 2.
 */
export interface Transport {
  readonly localId: PeerId;
  send(to: PeerId, data: unknown): void;
  broadcast(data: unknown): void;
  onMessage(handler: (from: PeerId, data: unknown) => void): Unsubscribe;
  onPeerJoined(handler: (peer: PeerId) => void): Unsubscribe;
  onPeerLeft(handler: (peer: PeerId) => void): Unsubscribe;
  close(): void;
}
