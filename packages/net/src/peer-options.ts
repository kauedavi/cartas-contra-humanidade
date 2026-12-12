/** Opções repassadas ao PeerJS (servidor de sinalização, STUN/TURN, logs). */
export interface PeerNetworkOptions {
  /** 0 = sem logs, 3 = tudo (útil para investigar problemas de conexão). */
  readonly debug?: 0 | 1 | 2 | 3;
  /** Servidores ICE (STUN/TURN). Sem isso, usa os padrões do PeerJS. */
  readonly config?: RTCConfiguration;
}
