import {
  CZAR_ROTATIONS,
  GAME_ERRORS,
  HAND_SIZE,
  HAND_SWAP_MAX_CARDS,
  MAX_PICK,
  MAX_PLAYERS,
  RULE_STYLES,
  type BlackCard,
  type GameSettings,
  type PlayerView,
  type WhiteCard,
} from '@cah/engine';
import { z } from 'zod';
import { idSchema, playerNameSchema, timestampSchema } from './common';

/**
 * Schemas zod do Cartas Contra a Humanidade, espelhando os tipos do motor (`@cah/engine`).
 * O `satisfies` faz o TypeScript avisar se um tipo do motor mudar e o schema ficar desatualizado.
 */

/** Visão da partida do CAH como vai pela rede: a do motor, marcada com o jogo da sala. */
export type CahView = PlayerView & { readonly game: 'cah' };

export const cahErrorSchema = z.enum(GAME_ERRORS);

const textSchema = z.string().max(500);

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
  houseRules: z.object({
    rebootTheUniverse: z.boolean(),
    handSwap: z.object({
      enabled: z.boolean(),
      everyRounds: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    }),
  }),
  excludedDeckIds: z.array(idSchema).max(MAX_DECKS),
}) satisfies z.ZodType<GameSettings>;

// ─── Intenções (jogador → anfitrião) ────────────────────────────────────────

/** Cria o schema de uma intenção do CAH (todas levam `game: 'cah'`). */
const cahIntent = <Shape extends z.ZodRawShape>(shape: Shape) =>
  z.object({ game: z.literal('cah'), ...shape });

const answerChoiceSchema = z.number().int().min(0).max(20);

/** O que um jogador do CAH pode pedir. O autor é sempre deduzido da conexão, nunca enviado. */
export const cahIntentSchema = z.discriminatedUnion('type', [
  cahIntent({ type: z.literal('playCards'), cardIds: z.array(idSchema).min(1).max(MAX_PICK) }),
  cahIntent({ type: z.literal('revealNext') }),
  cahIntent({ type: z.literal('chooseWinner'), answerIndex: answerChoiceSchema }),
  /** "Deus Está Morto": votar numa resposta. */
  cahIntent({ type: z.literal('vote'), answerIndex: answerChoiceSchema }),
  /** "Reiniciar o Universo": trocar estas cartas da mão por 1 ponto. */
  cahIntent({ type: z.literal('rebootHand'), cardIds: z.array(idSchema).min(1).max(HAND_SIZE) }),
  /** "Trocar cartas": trocar algumas cartas da mão, de graça, a cada tantas rodadas. */
  cahIntent({
    type: z.literal('swapHand'),
    cardIds: z.array(idSchema).min(1).max(HAND_SWAP_MAX_CARDS),
  }),
]);
export type CahIntent = z.infer<typeof cahIntentSchema>;

// ─── Visão (anfitrião → jogador) ────────────────────────────────────────────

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

/** Anotado com `CahView` para o tipo inferido ser o do motor (com `readonly`). */
export const cahViewSchema: z.ZodType<CahView> = z.object({
  game: z.literal('cah'),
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
        lastHandSwapRound: z.number().int().nonnegative().nullable(),
      }),
    )
    .max(MAX_PLAYERS),
  settings: settingsSchema,
  phase: phaseViewSchema,
});
