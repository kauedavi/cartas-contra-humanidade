import {
  CONSTELLATION_GOAL,
  FREEZE_TURNS,
  GIFT_SIZE,
  HEIST_SIZE,
  SATELLITE_TURNS,
  UNO_MAX_PLAYERS,
  type UnoPacks,
  type UnoPlayNote,
  type UnoPublicEffect,
} from '@cah/engine-uno';
import { z } from 'zod';
import { idSchema } from './common';
import {
  unoCardCountSchema,
  unoCardKindSchema,
  unoCardSchema,
  unoCardsSchema,
  unoColorSchema,
} from './unoCards';

/**
 * Schemas dos pacotes de cartas do SUN (seção 2.7): quais pacotes estão ligados, os efeitos que
 * ficam na mesa e as anotações de cada jogada (quem comprou, quem o Escudo protegeu...).
 */

/** Uma caixinha por pacote; o `satisfies` avisa se o motor ganhar um pacote novo. */
export const unoPacksSchema = z.object({
  eclipse: z.boolean(),
  supernova: z.boolean(),
  orbit: z.boolean(),
}) satisfies z.ZodType<UnoPacks>;

const turnsUpTo = (max: number) => z.number().int().min(1).max(max);

/** Os efeitos que todos veem (o Telescópio não vem: só quem espiou recebe a mão, em `peek`). */
const unoEffectSchemas = [
  z.object({ kind: z.literal('frozen'), playerId: idSchema, turns: turnsUpTo(FREEZE_TURNS) }),
  z.object({ kind: z.literal('marked'), playerId: idSchema }),
  z.object({ kind: z.literal('colorLock'), playerId: idSchema, color: unoColorSchema }),
  z.object({ kind: z.literal('openHand'), playerId: idSchema, ownerId: idSchema }),
  z.object({
    kind: z.literal('satellite'),
    playerId: idSchema,
    turns: turnsUpTo(SATELLITE_TURNS),
  }),
  z.object({ kind: z.literal('shield'), playerId: idSchema }),
  z.object({ kind: z.literal('gravity'), ownerId: idSchema }),
  z.object({ kind: z.literal('risingSun'), ownerId: idSchema, color: unoColorSchema }),
  z.object({ kind: z.literal('comet'), playerId: idSchema }),
  z.object({ kind: z.literal('fullMoon'), ownerId: idSchema }),
  z.object({
    kind: z.literal('constellation'),
    playerId: idSchema,
    color: unoColorSchema,
    progress: z
      .number()
      .int()
      .min(0)
      .max(CONSTELLATION_GOAL - 1),
    isAwaiting: z.boolean(),
  }),
  z.object({ kind: z.literal('blackout'), ownerId: idSchema }),
] as const;

export const unoEffectSchema = z.discriminatedUnion(
  'kind',
  unoEffectSchemas,
) satisfies z.ZodType<UnoPublicEffect>;

/**
 * No máximo um efeito de cada tipo por jogador (e os da mesa são únicos): um limite folgado
 * para barrar listas absurdas.
 */
export const unoEffectsSchema = z
  .array(unoEffectSchema)
  .max(UNO_MAX_PLAYERS * unoEffectSchemas.length);

/** Quantos jogadores viram cartas no Duelo: quem jogou e o alvo. */
const DUELISTS = 2;

/** O que a mesa precisa mostrar de uma jogada (as cartas que cada um comprou, o Duelo...). */
export const unoPlayNoteSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('shielded'), playerId: idSchema }),
  z.object({
    kind: z.literal('drew'),
    playerId: idSchema,
    count: unoCardCountSchema.min(1),
  }),
  z.object({ kind: z.literal('stole'), count: z.number().int().min(0).max(HEIST_SIZE) }),
  z.object({ kind: z.literal('gave'), count: z.number().int().min(0).max(GIFT_SIZE) }),
  z.object({ kind: z.literal('echoed'), cardKind: unoCardKindSchema.nullable() }),
  z.object({
    kind: z.literal('duel'),
    flips: z.array(z.object({ playerId: idSchema, cards: unoCardsSchema })).max(DUELISTS),
    loserId: idSchema.nullable(),
  }),
  z.object({ kind: z.literal('constellation'), isComplete: z.boolean() }),
  z.object({ kind: z.literal('comet'), playerId: idSchema.nullable() }),
  z.object({ kind: z.literal('blackHole') }),
]) satisfies z.ZodType<UnoPlayNote>;

/**
 * Cada jogador aparece em poucas anotações de uma mesma jogada (uma compra, um escudo...):
 * um limite folgado por jogador.
 */
const NOTES_PER_PLAYER = 4;
export const unoPlayNotesSchema = z
  .array(unoPlayNoteSchema)
  .max(UNO_MAX_PLAYERS * NOTES_PER_PLAYER);

/** Uma mão mostrada a quem vê (Mão Aberta e fim da mão). */
export const unoRevealedHandSchema = z.object({ playerId: idSchema, cards: unoCardsSchema });

/** Apagão Solar: a tentativa errada que passou a vez. */
export const unoMissSchema = z.object({ playerId: idSchema, card: unoCardSchema });
