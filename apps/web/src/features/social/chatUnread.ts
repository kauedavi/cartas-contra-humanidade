import type { PlayerId } from '@cah/engine';
import type { ChatMessage } from '@cah/protocol';

/** Id da mensagem mais nova (0 se o chat está vazio). */
export function newestMessageId(chat: readonly ChatMessage[]): number {
  return chat.at(-1)?.id ?? 0;
}

/** Mensagens dos outros que chegaram depois de `readUpTo` (as próprias não contam). */
export function countUnread(
  chat: readonly ChatMessage[],
  readUpTo: number,
  playerId: PlayerId,
): number {
  return chat.filter((message) => message.id > readUpTo && message.playerId !== playerId).length;
}
