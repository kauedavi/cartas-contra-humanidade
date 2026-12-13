import type { PlayerId } from '@cah/engine';
import type { GameSession } from '@cah/protocol';
import { useState } from 'react';
import { useChat } from '@/shared/social';
import { countUnread, newestMessageId } from './chatUnread';

/**
 * Chat lateral retrátil (RE-05): aberto ou fechado e quantas mensagens novas chegaram
 * enquanto estava fechado (a notificação no botão).
 */
export function useChatPanel(session: GameSession, playerId: PlayerId) {
  const messages = useChat(session);
  const [isOpen, setOpen] = useState(false);
  const [readUpTo, setReadUpTo] = useState(() => newestMessageId(messages));

  function setOpenAndRead(next: boolean) {
    setOpen(next);
    setReadUpTo(newestMessageId(messages));
  }

  return {
    messages,
    isOpen,
    unread: isOpen ? 0 : countUnread(messages, readUpTo, playerId),
    open: () => setOpenAndRead(true),
    close: () => setOpenAndRead(false),
  };
}
