import {
  GIFT_SIZE,
  MAX_DRAW_PENALTY,
  UNO_ERRORS,
  UNO_MAX_DECK_SIZE,
  UNO_MAX_PLAYERS,
  UNO_SCORING_MODES,
  type UnoPlayerView,
  type UnoSettings,
} from '@cah/engine-uno';
import { z } from 'zod';
import { idSchema, playerNameSchema, timestampSchema } from './common';
import {
  unoCardCountSchema,
  unoCardKindSchema,
  unoCardSchema,
  unoCardsSchema,
  unoColorSchema,
} from './unoCards';
import {
  unoEffectsSchema,
  unoMissSchema,
  unoPacksSchema,
  unoPlayNotesSchema,
  unoRevealedHandSchema,
} from './unoPacks';

/**
 * Schemas zod do SUN, espelhando os tipos do motor (`@cah/engine-uno`).
 * O `satisfies` faz o TypeScript avisar se um tipo do motor mudar e o schema ficar desatualizado.
 */

/** Visão da partida do SUN como vai pela rede: a do motor, marcada com o jogo da sala. */
export type UnoView = UnoPlayerView & { readonly game: 'uno' };

export const unoErrorSchema = z.enum(UNO_ERRORS);

/**
 * Regras da partida. Os limites finos (meta de 50 em 50, tempo de 10 a 120 s) ficam no motor
 * (`isValidUnoSettings`): aqui só se barra o que nem tem a forma certa.
 */
export const unoSettingsSchema = z.object({
  scoring: z.enum(UNO_SCORING_MODES),
  targetScore: z.number().int().positive(),
  turnSeconds: z.number().int().positive().nullable(),
  houseRules: z.object({
    stacking: z.boolean(),
    drawUntilPlayable: z.boolean(),
    jumpIn: z.boolean(),
    sevenZero: z.boolean(),
    wildDrawFourChallenge: z.boolean(),
    mirror: z.boolean(),
    drawSequence: z.boolean(),
  }),
  packs: unoPacksSchema,
}) satisfies z.ZodType<UnoSettings>;

// ─── Intenções (jogador → anfitrião) ────────────────────────────────────────

/** Cria o schema de uma intenção do SUN (todas levam `game: 'uno'`). */
const unoIntent = <Shape extends z.ZodRawShape>(shape: Shape) =>
  z.object({ game: z.literal('uno'), ...shape });

/** O que um jogador do SUN pode pedir. O autor é sempre deduzido da conexão, nunca enviado. */
export const unoIntentSchema = z.discriminatedUnion('type', [
  /**
   * Descarta uma carta (também fora da vez, no Corte). `color` só nas cartas sem cor;
   * `targetId` no 7 (regra 7 e 0), na Troca de Deck e nas cartas de pacote com alvo;
   * `chainIds` são as cartas que vão junto (Espelho e Sequência) e `giftIds`, as dadas no
   * Presente de Grego: o motor confere tudo.
   */
  unoIntent({
    type: z.literal('playCard'),
    cardId: idSchema,
    color: unoColorSchema.optional(),
    targetId: idSchema.optional(),
    chainIds: z.array(idSchema).max(UNO_MAX_DECK_SIZE).optional(),
    giftIds: z.array(idSchema).max(GIFT_SIZE).optional(),
  }),
  unoIntent({ type: z.literal('drawCard') }),
  unoIntent({ type: z.literal('passTurn') }),
  /** Grita "SUN!". */
  unoIntent({ type: z.literal('callLastCard') }),
  /** "Pegou!": aponta quem ficou com 1 carta sem avisar. */
  unoIntent({ type: z.literal('catchLastCard'), targetId: idSchema }),
  /** Desafia o +4 (ou +10) recebido. */
  unoIntent({ type: z.literal('challengeDrawFour') }),
]);
export type UnoIntent = z.infer<typeof unoIntentSchema>;

// ─── Visão (anfitrião → jogador) ────────────────────────────────────────────

const directionSchema = z.union([z.literal(1), z.literal(-1)]);
const pointsSchema = z.number().int().nonnegative();
const penaltySchema = z.number().int().nonnegative().max(MAX_DRAW_PENALTY);

const unoLastPlaySchema = z.object({
  playedBy: idSchema,
  cards: unoCardsSchema.min(1),
  targetId: idSchema.optional(),
  notes: unoPlayNotesSchema.optional(),
});

const unoPhaseViewSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('lobby') }),
  z.object({ kind: z.literal('waitingForPlayers') }),
  z.object({
    kind: z.literal('turn'),
    currentId: idSchema,
    direction: directionSchema,
    /** `null` durante o Apagão Solar, para quem não escolheu a cor. */
    color: unoColorSchema.nullable(),
    topCard: unoCardSchema,
    deadline: timestampSchema.nullable(),
    drawPenalty: penaltySchema,
    penaltyFloor: penaltySchema,
    penaltyFrom: idSchema.nullable(),
    lastCardRisk: idSchema.nullable(),
    drawFourBy: idSchema.nullable(),
    drawnCardId: idSchema.nullable(),
    lastPlay: unoLastPlaySchema.nullable(),
    topEffect: unoCardKindSchema.nullable(),
    effects: unoEffectsSchema,
    revealedHands: z.array(unoRevealedHandSchema).max(UNO_MAX_PLAYERS),
    peek: unoRevealedHandSchema.extend({ until: timestampSchema }).nullable(),
    miss: unoMissSchema.nullable(),
  }),
  z.object({
    kind: z.enum(['handOver', 'gameOver']),
    winnerId: idSchema,
    points: pointsSchema,
    cometHolderId: idSchema.nullable(),
    topCard: unoCardSchema,
    hands: z.array(unoRevealedHandSchema).max(UNO_MAX_PLAYERS),
  }),
]);

/** Anotado com `UnoView` para o tipo inferido ser o do motor (com `readonly`). */
export const unoViewSchema: z.ZodType<UnoView> = z.object({
  game: z.literal('uno'),
  playerId: idSchema,
  hand: unoCardsSchema,
  players: z
    .array(
      z.object({
        id: idSchema,
        name: playerNameSchema,
        score: pointsSchema,
        status: z.enum(['active', 'waiting']),
        connected: z.boolean(),
        handSize: unoCardCountSchema,
        calledLastCard: z.boolean(),
      }),
    )
    .max(UNO_MAX_PLAYERS),
  settings: unoSettingsSchema,
  handNumber: z.number().int().nonnegative(),
  drawPileSize: unoCardCountSchema,
  phase: unoPhaseViewSchema,
});
