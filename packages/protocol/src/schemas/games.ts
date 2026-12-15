import type { GameError } from '@cah/engine';
import type { UnoError } from '@cah/engine-uno';
import { z } from 'zod';
import {
  cahErrorSchema,
  cahIntentSchema,
  cahViewSchema,
  type CahIntent,
  type CahView,
} from './cah';
import {
  unoErrorSchema,
  unoIntentSchema,
  unoViewSchema,
  type UnoIntent,
  type UnoView,
} from './uno';

/**
 * O que vale para "qualquer jogo da sala". A sala roda um jogo só, escolhido ao criá-la;
 * visões e intenções levam o campo `game`, e a interface escolhe a tela por ele.
 *
 * - `cah`: Cartas Contra a Humanidade;
 * - `uno`: SUN (o código usa `uno` para o jogo de descarte; o nome na tela é "SUN").
 */

export const GAME_KINDS = ['cah', 'uno'] as const;
export type GameKind = (typeof GAME_KINDS)[number];
export const gameKindSchema = z.enum(GAME_KINDS);

/** Visão da partida, do jogo que a sala estiver rodando. */
export const gameViewSchema: z.ZodType<GameView> = z.union([cahViewSchema, unoViewSchema]);
export type GameView = CahView | UnoView;

/** Jogada pedida por um jogador, do jogo que a sala estiver rodando. */
export const playerIntentSchema = z.discriminatedUnion('game', [cahIntentSchema, unoIntentSchema]);
export type PlayerIntent = CahIntent | UnoIntent;

/** A jogada (ou o comando) é de outro jogo, não do que a sala está rodando. */
export const WRONG_GAME = 'wrong-game';

/** Motivo esperado de uma jogada recusada pelo motor do jogo (ou por ser de outro jogo). */
export const intentErrorSchema = z.union([
  cahErrorSchema,
  unoErrorSchema,
  z.literal(WRONG_GAME),
]) satisfies z.ZodType<IntentError>;
export type IntentError = GameError | UnoError | typeof WRONG_GAME;

/** A recusa veio do motor do CAH? (a tela do CAH só sabe explicar esses erros) */
export function isCahError(error: IntentError): error is GameError {
  return cahErrorSchema.safeParse(error).success;
}

/** A recusa veio do motor do SUN? */
export function isUnoError(error: IntentError): error is UnoError {
  return unoErrorSchema.safeParse(error).success;
}
