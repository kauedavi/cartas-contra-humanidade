import { useSyncExternalStore } from 'react';
import type { AdminRoom, AdminRoomState } from './adminRoom';

/** Bots e velocidade da sala de admin; o componente re-renderiza quando mudam. */
export function useAdminRoomState(room: AdminRoom): AdminRoomState {
  return useSyncExternalStore(room.subscribe, room.getState);
}
