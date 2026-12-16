import { DECKS } from '@cah/cards';
import { createRemoteSession } from '@cah/client';
import { createGameHost, roomGame } from '@cah/host';
import {
  claimPeerHost,
  connectToPeerHost,
  createPeerHost,
  type PeerNetworkOptions,
} from '@cah/net';
import type { GameSession, HostSession } from '@cah/protocol';
import { createAdminRoom, type AdminRoom } from '@/shared/admin';
import { loadSavedSkin } from '@/shared/skin';
import { loadIdentity, rememberPlayerId, rememberRoom, resumableRoom } from './identity';

/** Logs do PeerJS só em desenvolvimento (aparecem no console do navegador, F12). */
const PEER_OPTIONS: PeerNetworkOptions = { debug: import.meta.env.DEV ? 1 : 0 };

/** Cria uma sala neste navegador: ele vira o anfitrião. */
export async function hostRoom(name: string): Promise<HostSession> {
  const identity = loadIdentity(name);
  const transport = await createPeerHost(PEER_OPTIONS);
  // Depois de um F5, o anfitrião volta como jogador: se alguém assumir a sala, ele reencontra a mesa.
  rememberRoom(transport.roomCode);
  return createGameHost({
    transport,
    // A sala começa no CAH; o anfitrião troca de jogo no lobby.
    game: roomGame({ decks: DECKS }),
    host: { playerId: identity.playerId, name: identity.name, skin: loadSavedSkin() },
  });
}

/**
 * Abre a sala de admin (código `ADM23`): uma partida de testes só neste navegador, com bots.
 * Ela não fica guardada para depois de um F5 (os bots só existem nesta aba).
 */
export function openAdminRoom(name: string): AdminRoom {
  return createAdminRoom({ identity: loadIdentity(name), skin: loadSavedSkin() });
}

/**
 * Entra na sala de outro jogador pelo código. `isResuming` = voltando depois de recarregar
 * a página: se a sala sumiu (o anfitrião saiu), espera alguém assumir em vez de desistir.
 */
export function joinRoom(roomCode: string, name: string, isResuming = false): GameSession {
  rememberRoom(roomCode);
  return createRemoteSession({
    transport: connectToPeerHost(roomCode, PEER_OPTIONS, { isResuming }),
    roomCode,
    identity: loadIdentity(name),
    skin: loadSavedSkin(),
    onIdentityChange: rememberPlayerId,
  });
}

/**
 * Depois de um F5, volta para a sala em que esta aba estava, sempre como jogador.
 * (Se era o anfitrião, a sala só continua quando outro jogador assumir o controle:
 * até lá, esta aba fica esperando.)
 */
export function resumeSession(): GameSession | null {
  const room = resumableRoom();
  return room ? joinRoom(room.roomCode, room.name, true) : null;
}

export type TakeOverResult =
  | { readonly ok: true; readonly session: HostSession }
  | { readonly ok: false; readonly reason: 'cancelled' | 'timeout' };

/**
 * Migração (RF-07): este jogador vira o anfitrião da sala que perdeu o seu. Registra o mesmo
 * código (os outros já tentam reconectar a ele) e cria a partida a partir do que esta aba sabia.
 * Quem chama troca a sessão e só depois encerra a antiga, no mesmo instante:
 * assim a tela não pisca e a sessão antiga não chega a se conectar ao novo anfitrião.
 */
export async function takeOverRoom(
  previous: GameSession,
  signal: AbortSignal,
): Promise<TakeOverResult> {
  const { roomCode, playerId, view, skins } = previous.getSnapshot();
  const name = view?.players.find((p) => p.id === playerId)?.name;
  if (!view || !name) return { ok: false, reason: 'cancelled' };

  const claim = await claimPeerHost(roomCode, PEER_OPTIONS, signal);
  if (!claim.ok) return claim;
  // A sala continua no jogo da visão, com a partida remontada a partir dela (CAH e SUN).
  return {
    ok: true,
    session: createGameHost({
      transport: claim.transport,
      game: roomGame({ decks: DECKS }),
      host: { playerId, name, skin: loadSavedSkin() },
      restore: { view, skins, chat: previous.getChat() },
    }),
  };
}

/** Link de convite: abre o jogo já com o código preenchido. */
export function inviteLink(roomCode: string): string {
  const url = new URL(window.location.href);
  url.search = new URLSearchParams({ sala: roomCode }).toString();
  url.hash = '';
  return url.toString();
}

/** Código vindo do link de convite (?sala=XXXXX), se houver. */
export function roomCodeFromUrl(): string {
  return new URLSearchParams(window.location.search).get('sala') ?? '';
}
