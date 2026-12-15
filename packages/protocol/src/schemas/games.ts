import type { GameError } from '@cah/engine';
import { z } from 'zod';
import {
  cahErrorSchema,
  cahIntentSchema,
  cahViewSchema,
  type CahIntent,
  type CahView,
} from './cah';

/**
 * O que vale para "qualquer jogo da sala". A sala roda um jogo só, escolhido ao criá-la;
 * visões e intenções levam o campo `game`, e a interface escolhe a tela por ele.
 *
 * Por enquanto só existe o CAH. Quando entrar o SUN (etapa U3), cada item vira uma união
 * discriminada por `game` (ex.: `z.discriminatedUnion('game', [cahViewSchema, sunViewSchema])`).
 */

export const GAME_KINDS = ['cah'] as const;
export type GameKind = (typeof GAME_KINDS)[number];
export const gameKindSchema = z.enum(GAME_KINDS);

/** Visão da partida, do jogo que a sala estiver rodando. */
export const gameViewSchema = cahViewSchema;
export type GameView = CahView;

/** Jogada pedida por um jogador, do jogo que a sala estiver rodando. */
export const playerIntentSchema = cahIntentSchema;
export type PlayerIntent = CahIntent;

/** Motivo esperado de uma jogada recusada pelo motor do jogo. */
export const intentErrorSchema = cahErrorSchema;
export type IntentError = GameError;
