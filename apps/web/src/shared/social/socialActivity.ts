import { emoteById, type EmoteId } from '@cah/customization';
import type { PlayerId } from '@cah/engine';
import type { ChatMessage, EmoteAim, EmoteEvent, GameSession } from '@cah/protocol';

/** Emote que um jogador está fazendo agora. `key` muda a cada emote (o mesmo pode se repetir). */
export interface ActiveEmote {
  readonly key: number;
  readonly emote: EmoteId;
  /** Para onde o jogador mirou o emote. */
  readonly aim: EmoteAim;
}

/** Mensagem que está num balão acima do boneco. `key` é o id da mensagem. */
export interface ActiveBubble {
  readonly key: number;
  readonly text: string;
}

export interface SocialActivity {
  readonly emotes: Readonly<Record<PlayerId, ActiveEmote>>;
  readonly bubbles: Readonly<Record<PlayerId, ActiveBubble>>;
}

/** O balão fica um tempo mínimo e mais um pouco por letra (textos longos demoram a ler). */
const BUBBLE_BASE_MS = 3500;
const BUBBLE_MS_PER_CHAR = 45;
const BUBBLE_MAX_MS = 9000;

export function bubbleDurationMs(text: string): number {
  return Math.min(BUBBLE_MAX_MS, BUBBLE_BASE_MS + text.length * BUBBLE_MS_PER_CHAR);
}

type SocialSource = Pick<GameSession, 'getChat' | 'subscribeChat' | 'onEmote'>;

const EMPTY: SocialActivity = { emotes: {}, bubbles: {} };

/**
 * O que cada boneco está "fazendo" socialmente: o emote em andamento e o balão com a última
 * mensagem. Junta os eventos da sessão e apaga cada item quando o tempo dele acaba.
 *
 * Só escuta a sessão enquanto alguém acompanha (`subscribe`), então pode ser criado
 * durante a renderização sem efeitos colaterais. Funciona com o `useSyncExternalStore`.
 */
export function createSocialActivity(session: SocialSource) {
  let activity = EMPTY;
  let emoteCount = 0;
  let lastSeenMessageId = newestId(session.getChat());
  const listeners = new Set<() => void>();
  const timers = new Set<ReturnType<typeof setTimeout>>();
  let detach: (() => void) | null = null;

  function set(next: SocialActivity): void {
    activity = next;
    for (const listener of [...listeners]) listener();
  }

  /** Agenda a remoção do item, se ele ainda for o mesmo quando o tempo acabar. */
  function expire(kind: keyof SocialActivity, playerId: PlayerId, key: number, ms: number): void {
    const timer = setTimeout(() => {
      timers.delete(timer);
      if (activity[kind][playerId]?.key !== key) return;
      set(
        kind === 'emotes'
          ? { ...activity, emotes: without(activity.emotes, playerId) }
          : { ...activity, bubbles: without(activity.bubbles, playerId) },
      );
    }, ms);
    timers.add(timer);
  }

  function handleEmote({ playerId, emote, aim }: EmoteEvent): void {
    const key = ++emoteCount;
    set({ ...activity, emotes: { ...activity.emotes, [playerId]: { key, emote, aim } } });
    expire('emotes', playerId, key, emoteById(emote).durationMs);
  }

  function handleChat(): void {
    const chat = session.getChat();
    // Mensagens antigas (histórico de quem reconectou) não viram balão.
    const fresh = chat.filter((message) => message.id > lastSeenMessageId);
    lastSeenMessageId = Math.max(lastSeenMessageId, newestId(chat));
    if (fresh.length === 0) return;

    let bubbles = activity.bubbles;
    for (const { id, playerId, text } of fresh) {
      bubbles = { ...bubbles, [playerId]: { key: id, text } };
      expire('bubbles', playerId, id, bubbleDurationMs(text));
    }
    set({ ...activity, bubbles });
  }

  function start(): void {
    lastSeenMessageId = Math.max(lastSeenMessageId, newestId(session.getChat()));
    const stopEmotes = session.onEmote(handleEmote);
    const stopChat = session.subscribeChat(handleChat);
    detach = () => {
      stopEmotes();
      stopChat();
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
      activity = EMPTY;
    };
  }

  return {
    getSnapshot: () => activity,
    subscribe(listener: () => void): () => void {
      if (listeners.size === 0) start();
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size > 0) return;
        detach?.();
        detach = null;
      };
    },
  };
}

function newestId(chat: readonly ChatMessage[]): number {
  return chat.at(-1)?.id ?? 0;
}

function without<T>(record: Readonly<Record<PlayerId, T>>, playerId: PlayerId) {
  return Object.fromEntries(Object.entries(record).filter(([id]) => id !== playerId));
}
