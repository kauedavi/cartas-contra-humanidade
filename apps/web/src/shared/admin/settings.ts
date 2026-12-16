import { normalizeRoomCode } from '@cah/net';

/** Código que, digitado no "Entrar", abre a sala de admin em vez de procurar uma sala. */
export const ADMIN_ROOM_CODE = 'ADM23';

/** O código digitado é o da sala de admin? (aceita minúsculas, espaços e hífens) */
export function isAdminRoomCode(input: string): boolean {
  return normalizeRoomCode(input) === ADMIN_ROOM_CODE;
}

/** Bots que já entram com a sala (você + 3 = 4 jogadores, o bastante para os dois jogos). */
export const INITIAL_BOTS = 3;

/** Velocidades dos bots, na ordem dos botões. */
export const BOT_SPEED_OPTIONS = ['paused', 'slow', 'normal', 'fast'] as const;
export type BotSpeed = (typeof BOT_SPEED_OPTIONS)[number];

/** Tempo médio de pensar em cada velocidade, em ms (`null` = pausados). */
export const BOT_SPEEDS: Readonly<Record<BotSpeed, number | null>> = {
  paused: null,
  slow: 3000,
  normal: 1200,
  fast: 250,
};

export const BOT_SPEED_LABELS: Readonly<Record<BotSpeed, string>> = {
  paused: '⏸ Pausados',
  slow: '🐢 Lentos',
  normal: '🚶 Normal',
  fast: '⚡ Rápidos',
};

/** Nomes dos bots, na ordem em que entram. */
export const BOT_NAMES = [
  '🤖 Robô Zé',
  '🤖 Bina',
  '🤖 Chip',
  '🤖 Dona Byte',
  '🤖 Pixel',
  '🤖 Turbo',
  '🤖 Lua',
  '🤖 Biscoito',
  '🤖 Nina',
] as const;
