import type { PlayerId } from '@cah/engine';
import type { GameSession } from '@cah/protocol';
import { useEffect } from 'react';
import { playSound } from '@/shared/audio';
import { newestMessageId } from './chatUnread';
import { emoteSound } from './socialText';

/** Toca o som de mensagem nova (dos outros) e o som de cada emote (RA-01). */
export function useSocialSounds(session: GameSession, playerId: PlayerId): void {
  useEffect(() => {
    let lastSeen = newestMessageId(session.getChat());
    const stopChat = session.subscribeChat(() => {
      const chat = session.getChat();
      const hasNewFromOthers = chat.some((m) => m.id > lastSeen && m.playerId !== playerId);
      lastSeen = Math.max(lastSeen, newestMessageId(chat));
      if (hasNewFromOthers) playSound('chat');
    });
    const stopEmotes = session.onEmote(({ emote }) => playSound(emoteSound(emote)));
    return () => {
      stopChat();
      stopEmotes();
    };
  }, [session, playerId]);
}
