import type { EmoteId } from '@cah/customization';
import type { PlayerId } from '@cah/engine';
import type { PeerId } from '@cah/net';
import {
  type ChatMessage,
  type EmoteAim,
  createSocialFeed,
  createSocialLimits,
  type HostMessage,
  type SocialSendResult,
} from '@cah/protocol';

interface SocialRelayDeps {
  send(peer: PeerId, message: HostMessage): void;
  /** Jogadores com conexão ativa. */
  attached(): readonly (readonly [PlayerId, PeerId])[];
  now(): number;
  /** Nome atual do jogador, ou `null` se ele não está na sala. */
  nameOf(playerId: PlayerId): string | null;
}

/**
 * Chat e emotes da sala (RE-01, RE-05, RE-06). Como a presença, não passa pelo motor:
 * não afeta as regras. O anfitrião limpa o texto, aplica o limite de frequência de cada
 * jogador, carimba autor e horário e distribui para todos (inclusive o autor).
 */
export function createSocialRelay(deps: SocialRelayDeps) {
  const feed = createSocialFeed();
  // A chave é o jogador (não a conexão): reconectar não "zera" o limite.
  const limits = createSocialLimits(deps.now);
  let nextMessageId = 1;

  function broadcast(message: HostMessage): void {
    for (const [, peer] of deps.attached()) deps.send(peer, message);
  }

  return {
    getChat: feed.getChat,
    subscribeChat: feed.subscribeChat,
    onEmote: feed.onEmote,

    chat(playerId: PlayerId, text: string): SocialSendResult {
      const name = deps.nameOf(playerId);
      if (name === null) return 'offline';
      const check = limits.checkChat(playerId, text);
      if (!check.ok) return check.reason;

      const message = {
        id: nextMessageId++,
        playerId,
        name,
        text: check.text,
        sentAt: deps.now(),
      };
      feed.addChat(message);
      broadcast({ type: 'chat', message });
      return 'sent';
    },

    emote(playerId: PlayerId, emote: EmoteId, aim: EmoteAim): SocialSendResult {
      if (deps.nameOf(playerId) === null) return 'offline';
      if (!limits.allowEmote(playerId)) return 'too-fast';
      feed.emitEmote({ playerId, emote, aim });
      broadcast({ type: 'emote', playerId, emote, aim });
      return 'sent';
    },

    /** Retoma o chat do anfitrião anterior (migração): as mensagens antigas continuam lá. */
    restoreHistory(messages: readonly ChatMessage[]): void {
      feed.replaceChat(messages);
      nextMessageId = Math.max(nextMessageId, ...messages.map((m) => m.id + 1));
    },

    /** Quem acabou de (re)entrar recebe as últimas mensagens. */
    sendHistoryTo(peer: PeerId): void {
      deps.send(peer, { type: 'chatHistory', messages: [...feed.getChat()] });
    },

    /** O jogador saiu da sala: o limite dele não é mais necessário (o que ele disse fica). */
    forget(playerId: PlayerId): void {
      limits.forget(playerId);
    },
  };
}
