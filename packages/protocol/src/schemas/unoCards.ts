import {
  MAX_CARD_VALUE,
  UNO_ACTION_KINDS,
  UNO_COLORS,
  UNO_MAX_DECK_SIZE,
  UNO_WILD_KINDS,
  type UnoCard,
  type UnoCardKind,
} from '@cah/engine-uno';
import { z } from 'zod';
import { idSchema } from './common';

/** Schemas das cartas do SUN (baralho base e pacotes), espelhando os tipos do motor. */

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

/** O tipo de uma carta (o que o Eco repete, por exemplo). */
export const unoCardKindSchema = z.enum([
  'number',
  ...UNO_ACTION_KINDS,
  ...UNO_WILD_KINDS,
]) satisfies z.ZodType<UnoCardKind>;

/**
 * Uma lista de cartas. Uma mão pode crescer muito (acúmulos, "comprar até poder"), mas nunca
 * passa do maior baralho (com os três pacotes).
 */
export const unoCardsSchema = z.array(unoCardSchema).max(UNO_MAX_DECK_SIZE);

/** Uma quantidade de cartas (tamanho de mão, do monte...). */
export const unoCardCountSchema = z.number().int().nonnegative().max(UNO_MAX_DECK_SIZE);
