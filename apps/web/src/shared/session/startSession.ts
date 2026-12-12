import { DECKS } from '@cah/cards';
import { createRemoteSession } from '@cah/client';
import { createGameHost } from '@cah/host';
import { connectToPeerHost, createPeerHost, type PeerNetworkOptions } from '@cah/net';
import type { GameSession, HostSession } from '@cah/protocol';
import { loadSavedSkin } from '@/shared/skin';
import { loadIdentity, rememberPlayerId, rememberRoom, resumableRoom } from './identity';

/** Logs do PeerJS só em desenvolvimento (aparecem no console do navegador, F12). */
const PEER_OPTIONS: PeerNetworkOptions = { debug: import.meta.env.DEV ? 1 : 0 };

/** Cria uma sala neste navegador: ele vira o anfitrião. */
export async function hostRoom(name: string): Promise<HostSession> {
  const identity = loadIdentity(name);
  const transport = await createPeerHost(PEER_OPTIONS);
  return createGameHost({
    transport,
    decks: DECKS,
    host: { playerId: identity.playerId, name: identity.name, skin: loadSavedSkin() },
  });
}

/** Entra na sala de outro jogador pelo código. */
export function joinRoom(roomCode: string, name: string): GameSession {
  rememberRoom(roomCode);
  return createRemoteSession({
    transport: connectToPeerHost(roomCode, PEER_OPTIONS),
    roomCode,
    identity: loadIdentity(name),
    skin: loadSavedSkin(),
    onIdentityChange: rememberPlayerId,
  });
}

/**
 * Depois de um F5, volta para a sala em que esta aba estava (como jogador).
 * O anfitrião não volta: recarregar a página dele fecha a sala (migração na etapa 8).
 */
export function resumeSession(): GameSession | null {
  const room = resumableRoom();
  return room ? joinRoom(room.roomCode, room.name) : null;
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
