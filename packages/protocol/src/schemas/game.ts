import {
  CZAR_ROTATIONS,
  GAME_ERRORS,
  MAX_NAME_LENGTH,
  MAX_PICK,
  MAX_PLAYERS,
  RULE_STYLES,
  type BlackCard,
  type GameSettings,
  type PlayerView,
  type WhiteCard,
} from '@cah/engine';
import { z } from 'zod';

/**
 * Schemas zod espelhando os tipos do motor. O `satisfies` faz o TypeScript avisar
 * se um tipo do motor mudar e o schema ficar desatualizado.
 */

export const idSchema = z.string().min(1).max(64);
export const playerNameSchema = z
  .string()
  .min(1)
  .max(MAX_NAME_LENGTH * 2);
export const gameErrorSchema = z.enum(GAME_ERRORS);

const textSchema = z.string().max(500);
const timestampSchema = z.number().finite();

export const whiteCardSchema = z.object({
  id: idSchema,
  text: textSchema,
}) satisfies z.ZodType<WhiteCard>;

export const blackCardSchema = z.object({
  id: idSchema,
  text: textSchema,
  pick: z.union([z.literal(1), z.literal(2), z.literal(3)]),
}) satisfies z.ZodType<BlackCard>;

/** Limite de pacotes numa mensagem (bem acima dos que existem), contra listas gigantes. */
const MAX_DECKS = 64;

const timeLimitSchema = z.number().int().positive().nullable();

export const settingsSchema = z.object({
  pointsToWin: z.number().int().positive(),
  playTimeLimitSec: timeLimitSchema,
  judgeTimeLimitSec: timeLimitSchema,
  czarRotation: z.enum(CZAR_ROTATIONS),
  ruleStyle: z.enum(RULE_STYLES),
  houseRules: z.object({ rebootTheUniverse: z.boolean() }),
  excludedDeckIds: z.array(idSchema).max(MAX_DECKS),
}) satisfies z.ZodType<GameSettings>;

const playerIdList = z.array(idSchema).max(MAX_PLAYERS);
const answerCards = z.array(whiteCardSchema).max(MAX_PICK);

const answerIndexSchema = z.number().int().nonnegative().max(MAX_PLAYERS);

const roundResultSchema = z.object({
  roundNumber: z.number().int(),
  czarId: idSchema.nullable(),
  blackCard: blackCardSchema,
  winnerId: idSchema,
  answers: z
    .array(
      z.object({
        playerId: idSchema,
        cards: answerCards,
        votes: z.number().int().nonnegative().max(MAX_PLAYERS),
      }),
    )
    .max(MAX_PLAYERS),
});

const phaseViewSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('lobby') }),
  z.object({ kind: z.literal('waitingForPlayers') }),
  z.object({
    kind: z.literal('playing'),
    roundNumber: z.number().int(),
    czarId: idSchema.nullable(),
    blackCard: blackCardSchema,
    participants: playerIdList,
    submittedIds: playerIdList,
    deadline: timestampSchema.nullable(),
    yourSubmission: answerCards.nullable(),
  }),
  z.object({
    kind: z.literal('judging'),
    roundNumber: z.number().int(),
    czarId: idSchema.nullable(),
    blackCard: blackCardSchema,
    deadline: timestampSchema.nullable(),
    answers: z.array(z.object({ cards: answerCards }).nullable()).max(MAX_PLAYERS),
    revealedCount: z.number().int().nonnegative(),
    votedIds: playerIdList,
    canVote: z.boolean(),
    yourAnswerIndex: answerIndexSchema.nullable(),
    yourVote: answerIndexSchema.nullable(),
  }),
  z.object({ kind: z.literal('roundOver'), result: roundResultSchema }),
  z.object({ kind: z.literal('gameOver'), result: roundResultSchema }),
]);

/** Anotado com `PlayerView` para o tipo inferido ser o do motor (com `readonly`). */
export const playerViewSchema: z.ZodType<PlayerView> = z.object({
  playerId: idSchema,
  hand: z.array(whiteCardSchema).max(50),
  players: z
    .array(
      z.object({
        id: idSchema,
        name: playerNameSchema,
        score: z.number().int().nonnegative(),
        status: z.enum(['active', 'waiting']),
        connected: z.boolean(),
        handSize: z.number().int().nonnegative(),
      }),
    )
    .max(MAX_PLAYERS),
  settings: settingsSchema,
  phase: phaseViewSchema,
});
