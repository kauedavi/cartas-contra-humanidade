import { EMOTE_IDS } from '@cah/customization';
import { z } from 'zod';
import { idSchema, playerNameSchema } from './common';

/** Tamanho máximo de uma mensagem do chat. */
export const MAX_CHAT_LENGTH = 200;
/** Quantas mensagens o anfitrião guarda (quem entra depois recebe as últimas). */
export const CHAT_HISTORY_SIZE = 50;

export const emoteIdSchema = z.enum(EMOTE_IDS);

/** Maior giro da mira para os lados (rad): um pouco além de 90°, para mirar quem está do lado. */
export const MAX_AIM_YAW = 1.8;
/** Maior inclinação da mira para cima ou para baixo (rad). */
export const MAX_AIM_PITCH = 1.2;

/**
 * Para onde o jogador mira o emote, em radianos, a partir do próprio lugar: `yaw` positivo =
 * para a esquerda dele, `pitch` positivo = para cima. O boneco vira o corpo e o gesto para lá.
 */
export const emoteAimSchema = z.object({
  yaw: z.number().min(-MAX_AIM_YAW).max(MAX_AIM_YAW),
  pitch: z.number().min(-MAX_AIM_PITCH).max(MAX_AIM_PITCH),
});

export type EmoteAim = z.infer<typeof emoteAimSchema>;

/** Mira reta para a frente (o centro da mesa). */
export const FORWARD_AIM: EmoteAim = { yaw: 0, pitch: 0 };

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
  return cutAt(visible.replace(/\s+/g, ' ').trim(), MAX_CHAT_LENGTH);
}

/**
 * Corta em `max` unidades de texto sem partir um emoji ao meio. Emojis ocupam duas unidades
 * (um "par substituto"); a metade que sobra apareceria como "�" para todo mundo.
 */
function cutAt(text: string, max: number): string {
  const cut = text.slice(0, max);
  return isHighSurrogate(cut.charCodeAt(cut.length - 1)) ? cut.slice(0, -1) : cut;
}

function isHighSurrogate(code: number): boolean {
  return code >= 0xd800 && code <= 0xdbff;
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
