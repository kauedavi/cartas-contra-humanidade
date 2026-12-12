import { z } from 'zod';

/** Maior índice de carta na mão que pode estar "com o mouse em cima". */
const MAX_HAND_INDEX = 49;

/**
 * Presença de um jogador na mesa: para onde ele olha e o que faz com as cartas.
 * Não tem nada a ver com as regras: serve só para os bonecos parecerem vivos para os outros.
 */
export const presenceSchema = z.object({
  /** Para onde o jogador olha, de -1 a 1 (posição do mouse na tela; y positivo = para cima). */
  lookX: z.number().min(-1).max(1),
  lookY: z.number().min(-1).max(1),
  /** `holding` = segurando as cartas na frente do rosto; `resting` = cartas na mesa. */
  hands: z.enum(['holding', 'resting']),
  /** Carta da mão com o mouse em cima (os outros veem o verso dela levantado), ou `null`. */
  hover: z.number().int().min(0).max(MAX_HAND_INDEX).nullable(),
});

export type Presence = z.infer<typeof presenceSchema>;

export const IDLE_PRESENCE: Presence = { lookX: 0, lookY: 0, hands: 'resting', hover: null };
