import { skinSchema } from '@cah/customization';
import { UNO_MAX_DECK_SIZE } from '@cah/engine-uno';
import { z } from 'zod';
import { idSchema, playerNameSchema } from './schemas/common';
import {
  gameKindSchema,
  gameViewSchema,
  intentErrorSchema,
  playerIntentSchema,
} from './schemas/games';
import { presenceSchema } from './schemas/presence';
import {
  CHAT_HISTORY_SIZE,
  chatMessageSchema,
  chatTextSchema,
  emoteAimSchema,
  emoteIdSchema,
} from './schemas/social';

/**
 * Versão do protocolo. Aumente sempre que uma mensagem mudar de forma incompatível:
 * jogadores com versões diferentes do site recebem o aviso "version-mismatch".
 */
export const PROTOCOL_VERSION = 15;

// ─── Jogador → Anfitrião ────────────────────────────────────────────────────

/**
 * Ids de cartas da mão. No SUN uma mão pode crescer muito, mas nunca passa do maior baralho
 * (com os três pacotes); o limite certo de cada jogo é conferido pelo motor.
 */
const handCardIds = z.array(idSchema).max(UNO_MAX_DECK_SIZE);

/** Credenciais guardadas no navegador do jogador, usadas para reconectar. */
export const identitySchema = z.object({
  playerId: idSchema,
  /** Segredo que só o jogador e o anfitrião conhecem (impede alguém de "virar" outro jogador). */
  token: z.string().min(16).max(64),
  name: playerNameSchema,
});
export type PlayerIdentity = z.infer<typeof identitySchema>;

export const clientMessageSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('hello'),
    identity: identitySchema,
    /**
     * Cartas que o jogador tinha na mão. Só um anfitrião que acabou de assumir a sala
     * (migração, RF-07) usa isso, e só confia em cartas que ainda estão no monte.
     */
    hand: handCardIds.optional(),
  }),
  z.object({ type: z.literal('intent'), intent: playerIntentSchema }),
  /** Aparência do boneco (enviada ao entrar e sempre que o jogador salva o editor). */
  z.object({ type: z.literal('setSkin'), skin: skinSchema }),
  /** Para onde olha e o que faz com as cartas (enviado várias vezes por segundo, só quando muda). */
  z.object({ type: z.literal('presence'), presence: presenceSchema }),
  /** Mensagem no chat (o anfitrião limpa o texto e carimba autor e horário). */
  z.object({ type: z.literal('chat'), text: chatTextSchema }),
  /** Gesto ou careta do boneco (RE-01). */
  z.object({ type: z.literal('emote'), emote: emoteIdSchema, aim: emoteAimSchema }),
  /** Saída voluntária (diferente de cair: o lugar é liberado). */
  z.object({ type: z.literal('leave') }),
]);
export type ClientMessage = z.infer<typeof clientMessageSchema>;

// ─── Anfitrião → Jogador ────────────────────────────────────────────────────

export const JOIN_REJECTIONS = [
  'version-mismatch',
  'bad-token',
  'room-full',
  'name-taken',
  'invalid-name',
  'invalid-identity',
  'kicked',
  /** O mesmo jogador abriu outra aba; esta conexão foi substituída. */
  'replaced',
] as const;
export type JoinRejection = (typeof JOIN_REJECTIONS)[number];

export const hostMessageSchema = z.discriminatedUnion('type', [
  /**
   * Entrada aceita. `playerId` pode diferir do enviado (jogador recuperado pelo nome).
   * `hostId` diz quem é o anfitrião (depois de uma migração, não é mais quem criou a sala).
   * `game` diz qual jogo a sala roda.
   */
  z.object({
    type: z.literal('welcome'),
    playerId: idSchema,
    hostId: idSchema,
    game: gameKindSchema,
  }),
  z.object({ type: z.literal('rejected'), reason: z.enum(JOIN_REJECTIONS) }),
  /** Estado da partida visto por este jogador + relógio do anfitrião (para os prazos). */
  z.object({ type: z.literal('state'), view: gameViewSchema, hostNow: z.number().finite() }),
  z.object({ type: z.literal('intentRejected'), error: intentErrorSchema }),
  /**
   * Aparência de um jogador. Vai separada do `state` porque pode ter uma foto:
   * cada skin é enviada uma vez (ao entrar e quando muda), não a cada jogada.
   */
  z.object({ type: z.literal('skin'), playerId: idSchema, skin: skinSchema }),
  /** Presença de outro jogador, repassada pelo anfitrião. */
  z.object({ type: z.literal('presence'), playerId: idSchema, presence: presenceSchema }),
  /** Mensagem nova no chat (vai para todos, inclusive o autor). */
  z.object({ type: z.literal('chat'), message: chatMessageSchema }),
  /** Últimas mensagens do chat, para quem acabou de (re)entrar. Substitui o histórico local. */
  z.object({
    type: z.literal('chatHistory'),
    messages: z.array(chatMessageSchema).max(CHAT_HISTORY_SIZE),
  }),
  /** Emote de um jogador (vai para todos, inclusive o autor). */
  z.object({
    type: z.literal('emote'),
    playerId: idSchema,
    emote: emoteIdSchema,
    aim: emoteAimSchema,
  }),
]);
export type HostMessage = z.infer<typeof hostMessageSchema>;

// ─── Codificação ────────────────────────────────────────────────────────────

export type ParseResult<T> =
  | { readonly ok: true; readonly message: T }
  | { readonly ok: false; readonly reason: 'version-mismatch' | 'invalid' };

/** Acrescenta a versão do protocolo à mensagem, antes de enviá-la. */
export function encodeMessage(message: ClientMessage | HostMessage): unknown {
  return { v: PROTOCOL_VERSION, ...message };
}

function parseWith<T>(schema: z.ZodType<T>, data: unknown): ParseResult<T> {
  const versioned = z.object({ v: z.number() }).safeParse(data);
  if (!versioned.success) return { ok: false, reason: 'invalid' };
  if (versioned.data.v !== PROTOCOL_VERSION) return { ok: false, reason: 'version-mismatch' };

  const parsed = schema.safeParse(data);
  return parsed.success ? { ok: true, message: parsed.data } : { ok: false, reason: 'invalid' };
}

/** Valida uma mensagem recebida de um jogador (dado não confiável). */
export const parseClientMessage = (data: unknown) => parseWith(clientMessageSchema, data);

/** Valida uma mensagem recebida do anfitrião. */
export const parseHostMessage = (data: unknown) => parseWith(hostMessageSchema, data);
