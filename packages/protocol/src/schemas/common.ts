import { MAX_NAME_LENGTH } from '@cah/engine';
import { z } from 'zod';

/** Schemas usados por todos os jogos e mensagens. */

export const idSchema = z.string().min(1).max(64);

export const playerNameSchema = z
  .string()
  .min(1)
  .max(MAX_NAME_LENGTH * 2);

export const timestampSchema = z.number().finite();
