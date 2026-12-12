import type { PlayerId } from '@cah/engine';
import type { PeerId } from '@cah/net';

interface PlayerRecord {
  token: string;
  peer: PeerId | null;
}

/**
 * Liga cada jogador (id permanente + token secreto) à conexão atual dele.
 * A conexão muda a cada reconexão; o jogador continua o mesmo.
 */
export function createRegistry() {
  const players = new Map<PlayerId, PlayerRecord>();
  const peers = new Map<PeerId, PlayerId>();

  return {
    register(playerId: PlayerId, token: string): void {
      players.set(playerId, { token, peer: null });
    },

    has: (playerId: PlayerId) => players.has(playerId),

    tokenMatches: (playerId: PlayerId, token: string) => players.get(playerId)?.token === token,

    setToken(playerId: PlayerId, token: string): void {
      const record = players.get(playerId);
      if (record) record.token = token;
    },

    /** Liga o jogador à conexão. Devolve a conexão anterior, se havia (outra aba). */
    attach(playerId: PlayerId, peer: PeerId): PeerId | null {
      const record = players.get(playerId);
      if (!record) throw new Error(`attach: jogador ${playerId} não registrado`);
      const previous = record.peer;
      if (previous) peers.delete(previous);
      record.peer = peer;
      peers.set(peer, playerId);
      return previous;
    },

    /** A conexão caiu: devolve de quem ela era. */
    detach(peer: PeerId): PlayerId | null {
      const playerId = peers.get(peer);
      if (playerId === undefined) return null;
      peers.delete(peer);
      const record = players.get(playerId);
      if (record) record.peer = null;
      return playerId;
    },

    /** Esquece o jogador (saiu ou foi expulso). Devolve a conexão dele, se havia. */
    forget(playerId: PlayerId): PeerId | null {
      const peer = players.get(playerId)?.peer ?? null;
      if (peer) peers.delete(peer);
      players.delete(playerId);
      return peer;
    },

    playerOf: (peer: PeerId) => peers.get(peer) ?? null,
    peerOf: (playerId: PlayerId) => players.get(playerId)?.peer ?? null,

    /** Jogadores com conexão ativa. */
    attached: (): [PlayerId, PeerId][] => [...peers].map(([peer, playerId]) => [playerId, peer]),
  };
}

export type Registry = ReturnType<typeof createRegistry>;
