/**
 * Sala de admin (código `ADM23`): partida de testes neste navegador, com bots e ferramentas
 * para dar cartas. A tela do menu fica em `features/admin`; aqui, a sala em si.
 */
export { createAdminRoom, type AdminRoom, type AdminRoomState } from './adminRoom';
export {
  ADMIN_ROOM_CODE,
  BOT_SPEED_LABELS,
  BOT_SPEED_OPTIONS,
  isAdminRoomCode,
  type BotSpeed,
} from './settings';
export { useAdminRoomState } from './useAdminRoomState';
