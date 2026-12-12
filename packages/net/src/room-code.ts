/** Letras e números sem os que confundem ao ditar ou ler (0/O, 1/I/L). */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 5;

/** Prefixo dos ids no servidor público do PeerJS, para não colidir com outros apps. */
const PEER_ID_PREFIX = 'cah-br-3d-';

/**
 * Gera um código de sala aleatório. Usa `crypto.getRandomValues`, que funciona
 * também em http:// na rede local (diferente de `crypto.randomUUID`).
 */
export function generateRoomCode(): string {
  const values = crypto.getRandomValues(new Uint32Array(ROOM_CODE_LENGTH));
  return Array.from(values, (value) => ALPHABET[value % ALPHABET.length]).join('');
}

/** Limpa o que o jogador digitou: maiúsculas, sem espaços e sem hífens. */
export function normalizeRoomCode(input: string): string {
  return input.toUpperCase().replace(/[\s-]/g, '');
}

export function isValidRoomCode(code: string): boolean {
  return code.length === ROOM_CODE_LENGTH && [...code].every((char) => ALPHABET.includes(char));
}

export function roomCodeToPeerId(code: string): string {
  return `${PEER_ID_PREFIX}${code}`;
}
