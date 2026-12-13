import { EMOTE_IDS } from '@cah/customization';
import { z } from 'zod';
import { idSchema, playerNameSchema } from './game';

/** Tamanho máximo de uma mensagem do chat. */
export const MAX_CHAT_LENGTH = 200;
/** Quantas mensagens o anfitrião guarda (quem entra depois recebe as últimas). */
export const CHAT_HISTORY_SIZE = 50;

export const emoteIdSchema = z.enum(EMOTE_IDS);

export const chatTextSchema = z.string().min(1).max(MAX_CHAT_LENGTH);

/** Mensagem do chat como o anfitrião distribui (autor e horário carimbados por ele). */
export const chatMessageSchema = z.object({
  /** Número sequencial dado pelo anfitrião (único na sala). */
  id: z.number().int().nonnegative(),
  playerId: idSchema,
  /** Nome no momento do envio: continua certo mesmo se o jogador sair da sala. */
  name: playerNameSchema,
  text: chatTextSchema,
  /** Relógio do anfitrião. */
  sentAt: z.number().finite(),
});

export type ChatMessage = z.infer<typeof chatMessageSchema>;

/**
 * Limpa o texto digitado: tira caracteres de controle, junta espaços e quebras de linha
 * e corta no tamanho máximo. Devolve `''` se não sobrar nada.
 */
export function normalizeChatText(text: string): string {
  const visible = Array.from(text, (char) => (isControl(char) ? ' ' : char)).join('');
  return visible.replace(/\s+/g, ' ').trim().slice(0, MAX_CHAT_LENGTH);
}

/** Caracteres invisíveis de controle (quebra de linha, tab, "apagar"...). */
function isControl(char: string): boolean {
  const code = char.charCodeAt(0);
  return code < 0x20 || code === 0x7f;
}

/** Acrescenta uma mensagem ao histórico, mantendo só as últimas `CHAT_HISTORY_SIZE`. */
export function appendChat(
  log: readonly ChatMessage[],
  message: ChatMessage,
): readonly ChatMessage[] {
  return [...log, message].slice(-CHAT_HISTORY_SIZE);
}
