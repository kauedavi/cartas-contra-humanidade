import type { ChatMessage, GameSession } from '@cah/protocol';
import { useSyncExternalStore } from 'react';

/** Últimas mensagens do chat (re-renderiza a cada mensagem nova). */
export function useChat(session: GameSession): readonly ChatMessage[] {
  return useSyncExternalStore(session.subscribeChat, session.getChat);
}
