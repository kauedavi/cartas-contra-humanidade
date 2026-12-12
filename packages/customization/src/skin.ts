import { z } from 'zod';
import { EXPRESSIONS, FACE_ACCESSORIES, HATS, idsOf } from './catalog';

const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i, 'Cor deve estar no formato #rrggbb');

/** Tamanho máximo da imagem de rosto já comprimida (data URL WebP 256×256). */
export const MAX_FACE_IMAGE_BYTES = 150_000;

/**
 * Formato da skin de um jogador. Cada camada do rosto é independente:
 * dá para usar foto + acessórios, só olhos cartoon, ou tudo junto.
 *
 * É validado com zod porque chega pela rede, vindo de outros jogadores.
 */
export const skinSchema = z.object({
  bodyColor: hexColor,
  handColor: hexColor,
  face: z.object({
    /** Imagem recortada (data URL) ou `null` para não usar foto. */
    image: z.string().startsWith('data:image/').max(MAX_FACE_IMAGE_BYTES).nullable(),
    showEyes: z.boolean(),
    showMouth: z.boolean(),
    defaultExpression: z.enum(idsOf(EXPRESSIONS)),
  }),
  hat: z.enum(idsOf(HATS)),
  faceAccessory: z.enum(idsOf(FACE_ACCESSORIES)),
});

export type Skin = z.infer<typeof skinSchema>;

export const DEFAULT_SKIN: Skin = {
  bodyColor: '#3a86ff',
  handColor: '#f1faee',
  face: { image: null, showEyes: true, showMouth: true, defaultExpression: 'neutral' },
  hat: 'none',
  faceAccessory: 'none',
};

/** Valida uma skin recebida; se for inválida, usa a padrão (nunca quebra o jogo). */
export function parseSkin(data: unknown): Skin {
  const result = skinSchema.safeParse(data);
  return result.success ? result.data : DEFAULT_SKIN;
}
