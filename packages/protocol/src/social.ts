import type { ChatMessage } from './schemas/social';
import { appendChat, normalizeChatText } from './schemas/social';
import { CHAT_RATE_LIMIT, EMOTE_RATE_LIMIT, createRateLimiter } from './rate-limit';
import type { EmoteEvent, GameSession } from './session';

/**
 * Peças do chat e dos emotes usadas tanto pelo anfitrião quanto pelo jogador:
 * o histórico com seus ouvintes e os limites de frequência.
 */

type SocialFeedMethods = Pick<GameSession, 'getChat' | 'subscribeChat' | 'onEmote'>;

/** Histórico do chat e avisos de emote de uma sessão. */
export interface SocialFeed extends SocialFeedMethods {
  addChat(message: ChatMessage): void;
  /** Troca o histórico inteiro (ex.: o que o anfitrião envia ao reconectar). */
  replaceChat(messages: readonly ChatMessage[]): void;
  emitEmote(event: EmoteEvent): void;
}

export function createSocialFeed(): SocialFeed {
  let chat: readonly ChatMessage[] = [];
  const chatListeners = new Set<() => void>();
  const emoteListeners = new Set<(event: EmoteEvent) => void>();

  function setChat(next: readonly ChatMessage[]): void {
    chat = next;
    for (const listener of [...chatListeners]) listener();
  }

  return {
    getChat: () => chat,
    subscribeChat(listener) {
      chatListeners.add(listener);
      return () => chatListeners.delete(listener);
    },
    onEmote(listener) {
      emoteListeners.add(listener);
      return () => emoteListeners.delete(listener);
    },
    addChat: (message) => setChat(appendChat(chat, message)),
    replaceChat: (messages) => setChat(messages),
    emitEmote(event) {
      for (const listener of [...emoteListeners]) listener(event);
    },
  };
}

export type ChatCheck =
  | { readonly ok: true; readonly text: string }
  | { readonly ok: false; readonly reason: 'empty' | 'too-fast' };

/**
 * Limites de frequência do chat e dos emotes, por remetente (RE-06).
 * A chave é quem envia (o id do jogador, no anfitrião; qualquer texto fixo, no jogador).
 */
export function createSocialLimits(now: () => number) {
  const chat = createRateLimiter(CHAT_RATE_LIMIT, now);
  const emote = createRateLimiter(EMOTE_RATE_LIMIT, now);

  return {
    /** Limpa o texto e confere o limite. Texto vazio não gasta ficha. */
    checkChat(key: string, text: string): ChatCheck {
      const clean = normalizeChatText(text);
      if (!clean) return { ok: false, reason: 'empty' };
      return chat.allow(key) ? { ok: true, text: clean } : { ok: false, reason: 'too-fast' };
    },
    allowEmote: (key: string) => emote.allow(key),
    forget(key: string): void {
      chat.forget(key);
      emote.forget(key);
    },
  };
}
