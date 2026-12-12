import type { PlayerIdentity } from '@cah/protocol';

/**
 * Identidade do jogador neste navegador.
 *
 * Fica no `sessionStorage` (uma por aba): sobrevive a um F5, permitindo
 * reconectar no mesmo lugar, e permite testar com várias abas no mesmo PC.
 * O último nome usado fica no `localStorage`, só para preencher o campo.
 */
const IDENTITY_KEY = 'cah:identity';
const LAST_NAME_KEY = 'cah:last-name';

/** Id aleatório em hexadecimal. `crypto.getRandomValues` funciona também em http:// na rede local. */
function randomHex(bytes: number): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

function readStored(): PlayerIdentity | null {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(IDENTITY_KEY) ?? 'null');
    if (typeof parsed !== 'object' || parsed === null) return null;
    if (!('playerId' in parsed) || !('token' in parsed)) return null;
    const { playerId, token } = parsed;
    return typeof playerId === 'string' && typeof token === 'string'
      ? { playerId, token, name: '' }
      : null;
  } catch {
    return null;
  }
}

function store(identity: PlayerIdentity): void {
  sessionStorage.setItem(IDENTITY_KEY, JSON.stringify(identity));
  localStorage.setItem(LAST_NAME_KEY, identity.name);
}

/** Recupera (ou cria) a identidade desta aba, com o nome informado. */
export function loadIdentity(name: string): PlayerIdentity {
  const stored = readStored();
  const identity: PlayerIdentity = {
    playerId: stored?.playerId ?? randomHex(8),
    token: stored?.token ?? randomHex(16),
    name: name.trim(),
  };
  store(identity);
  return identity;
}

/** O anfitrião pode nos devolver outro id (recuperamos um lugar pelo nome). */
export function rememberPlayerId(playerId: string): void {
  const stored = readStored();
  if (stored) store({ ...stored, playerId, name: lastUsedName() });
}

export function lastUsedName(): string {
  return localStorage.getItem(LAST_NAME_KEY) ?? '';
}

// ─── Sala atual (para voltar sozinho depois de um F5) ──────────────────────

const ROOM_KEY = 'cah:room';

export function rememberRoom(roomCode: string): void {
  sessionStorage.setItem(ROOM_KEY, roomCode);
}

export function forgetRoom(): void {
  sessionStorage.removeItem(ROOM_KEY);
}

/** Sala em que esta aba estava como jogador, se houver. */
export function resumableRoom(): { roomCode: string; name: string } | null {
  const roomCode = sessionStorage.getItem(ROOM_KEY);
  const name = lastUsedName();
  return roomCode && name ? { roomCode, name } : null;
}
