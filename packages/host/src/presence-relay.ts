import type { PlayerId } from '@cah/engine';
import type { PeerId } from '@cah/net';
import type { HostMessage, Presence } from '@cah/protocol';

interface PresenceRelayDeps {
  send(peer: PeerId, message: HostMessage): void;
  /** Jogadores com conexão ativa. */
  attached(): readonly (readonly [PlayerId, PeerId])[];
}

/**
 * Repassa a presença (olhar e cartas) de cada jogador para os outros.
 * Não passa pelo motor nem pelo `state`: muda várias vezes por segundo e não afeta as regras.
 */
export function createPresenceRelay(deps: PresenceRelayDeps) {
  let presence: Readonly<Record<PlayerId, Presence>> = {};

  return {
    /** Presença de todos (inclusive o anfitrião). */
    all: () => presence,

    /** Guarda a presença do jogador e envia a todos os outros conectados. */
    update(playerId: PlayerId, next: Presence): void {
      presence = { ...presence, [playerId]: next };
      for (const [otherId, peer] of deps.attached()) {
        if (otherId !== playerId) deps.send(peer, { type: 'presence', playerId, presence: next });
      }
    },

    /** Quem acabou de (re)entrar recebe a presença atual dos outros. */
    sendAllTo(peer: PeerId, playerId: PlayerId): void {
      for (const [otherId, current] of Object.entries(presence)) {
        if (otherId !== playerId)
          deps.send(peer, { type: 'presence', playerId: otherId, presence: current });
      }
    },

    forget(playerId: PlayerId): void {
      if (!(playerId in presence)) return;
      presence = Object.fromEntries(Object.entries(presence).filter(([id]) => id !== playerId));
    },
  };
}
