import {
  MAX_CARD_VALUE,
  UNO_ACTION_KINDS,
  UNO_COLORS,
  UNO_DECK_SIZE,
  UNO_ERRORS,
  UNO_MAX_PLAYERS,
  UNO_SCORING_MODES,
  UNO_WILD_KINDS,
  type UnoCard,
  type UnoPlayerView,
  type UnoSettings,
} from '@cah/engine-uno';
import { z } from 'zod';
import { idSchema, playerNameSchema, timestampSchema } from './common';

/**
 * Schemas zod do SUN, espelhando os tipos do motor (`@cah/engine-uno`).
 * O `satisfies` faz o TypeScript avisar se um tipo do motor mudar e o schema ficar desatualizado.
 */

/** Visão da partida do SUN como vai pela rede: a do motor, marcada com o jogo da sala. */
export type UnoView = UnoPlayerView & { readonly game: 'uno' };

export const unoErrorSchema = z.enum(UNO_ERRORS);

export const unoColorSchema = z.enum(UNO_COLORS);

export const unoCardSchema = z.discriminatedUnion('kind', [
  z.object({
    id: idSchema,
    kind: z.literal('number'),
    color: unoColorSchema,
    value: z.number().int().min(0).max(MAX_CARD_VALUE),
  }),
  z.object({ id: idSchema, kind: z.enum(UNO_ACTION_KINDS), color: unoColorSchema }),
  z.object({ id: idSchema, kind: z.enum(UNO_WILD_KINDS) }),
]) satisfies z.ZodType<UnoCard>;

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
}) satisfies z.ZodType<UnoSettings>;

// ─── Intenções (jogador → anfitrião) ────────────────────────────────────────

/** Cria o schema de uma intenção do SUN (todas levam `game: 'uno'`). */
const unoIntent = <Shape extends z.ZodRawShape>(shape: Shape) =>
  z.object({ game: z.literal('uno'), ...shape });

/** O que um jogador do SUN pode pedir. O autor é sempre deduzido da conexão, nunca enviado. */
export const unoIntentSchema = z.discriminatedUnion('type', [
  /**
   * Descarta uma carta (também fora da vez, no Corte). `color` só nos coringas e `targetId`
   * só no 7 com a regra 7 e 0; `chainIds` são as cartas que vão junto (Espelho e Sequência):
   * o motor confere.
   */
  unoIntent({
    type: z.literal('playCard'),
    cardId: idSchema,
    color: unoColorSchema.optional(),
    targetId: idSchema.optional(),
    chainIds: z.array(idSchema).max(UNO_DECK_SIZE).optional(),
  }),
  unoIntent({ type: z.literal('drawCard') }),
  unoIntent({ type: z.literal('passTurn') }),
  /** Grita "SUN!". */
  unoIntent({ type: z.literal('callLastCard') }),
  /** "Pegou!": aponta quem ficou com 1 carta sem avisar. */
  unoIntent({ type: z.literal('catchLastCard'), targetId: idSchema }),
  /** Desafia o +4 recebido. */
  unoIntent({ type: z.literal('challengeDrawFour') }),
]);
export type UnoIntent = z.infer<typeof unoIntentSchema>;

// ─── Visão (anfitrião → jogador) ────────────────────────────────────────────

/** Uma mão pode crescer muito (acúmulos, "comprar até poder"), mas nunca passa do baralho. */
const unoCards = z.array(unoCardSchema).max(UNO_DECK_SIZE);
const cardCount = z.number().int().nonnegative().max(UNO_DECK_SIZE);
const directionSchema = z.union([z.literal(1), z.literal(-1)]);
const pointsSchema = z.number().int().nonnegative();

const unoPhaseViewSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('lobby') }),
  z.object({ kind: z.literal('waitingForPlayers') }),
  z.object({
    kind: z.literal('turn'),
    currentId: idSchema,
    direction: directionSchema,
    color: unoColorSchema,
    topCard: unoCardSchema,
    deadline: timestampSchema.nullable(),
    drawPenalty: cardCount,
    lastCardRisk: idSchema.nullable(),
    drawFourBy: idSchema.nullable(),
    drawnCardId: idSchema.nullable(),
    lastPlay: z.object({ playedBy: idSchema, cards: unoCards.min(1) }).nullable(),
  }),
  z.object({
    kind: z.enum(['handOver', 'gameOver']),
    winnerId: idSchema,
    points: pointsSchema,
    topCard: unoCardSchema,
    hands: z.array(z.object({ playerId: idSchema, cards: unoCards })).max(UNO_MAX_PLAYERS),
  }),
]);

/** Anotado com `UnoView` para o tipo inferido ser o do motor (com `readonly`). */
export const unoViewSchema: z.ZodType<UnoView> = z.object({
  game: z.literal('uno'),
  playerId: idSchema,
  hand: unoCards,
  players: z
    .array(
      z.object({
        id: idSchema,
        name: playerNameSchema,
        score: pointsSchema,
        status: z.enum(['active', 'waiting']),
        connected: z.boolean(),
        handSize: cardCount,
        calledLastCard: z.boolean(),
      }),
    )
    .max(UNO_MAX_PLAYERS),
  settings: unoSettingsSchema,
  handNumber: z.number().int().nonnegative(),
  drawPileSize: cardCount,
  phase: unoPhaseViewSchema,
});
