import { z } from 'zod';

/**
 * Versão do protocolo. Aumente sempre que uma mensagem mudar de formato,
 * para que jogadores com versões diferentes do site recebam um aviso claro.
 */
export const PROTOCOL_VERSION = 1;

/**
 * Envelope comum a toda mensagem da rede. O conteúdo de cada tipo
 * (`type` + `payload`) é definido na etapa 2.
 */
export const envelopeSchema = z.object({
  v: z.literal(PROTOCOL_VERSION),
  type: z.string().min(1).max(64),
  payload: z.unknown(),
});

export type Envelope = z.infer<typeof envelopeSchema>;

/** Valida dados recebidos de outro jogador. Nunca confie em dados da rede sem validar. */
export function parseEnvelope(data: unknown): Envelope | null {
  const result = envelopeSchema.safeParse(data);
  return result.success ? result.data : null;
}
