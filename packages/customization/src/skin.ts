import { z } from 'zod';
import { EXPRESSIONS, FACE_ACCESSORIES, HATS, idsOf } from './catalog';

const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i, 'Cor deve estar no formato #rrggbb');

/** Tamanho máximo da imagem de rosto já comprimida (data URL WebP 256×256). */
export const MAX_FACE_IMAGE_BYTES = 150_000;

/** Lado, em pixels, da imagem de rosto recortada. */
export const FACE_IMAGE_SIZE = 256;

/**
 * Só imagens rasterizadas comuns, em base64. SVG fica de fora: é texto que pode
 * carregar scripts e outros truques, e não precisamos dele para uma foto.
 */
const faceImageSchema = z
  .string()
  .max(MAX_FACE_IMAGE_BYTES)
  .regex(/^data:image\/(webp|png|jpeg);base64,[a-z0-9+/]+=*$/i, 'Imagem inválida');

/**
 * Formato da skin de um jogador. Cada camada do rosto é independente:
 * dá para usar foto + acessórios, só olhos cartoon, ou tudo junto (RP-03).
 *
 * É validado com zod porque chega pela rede, vindo de outros jogadores.
 */
export const skinSchema = z.object({
  bodyColor: hexColor,
  handColor: hexColor,
  face: z.object({
    /** Imagem recortada (data URL) ou `null` se o jogador não enviou foto. */
    image: faceImageSchema.nullable(),
    /** Liga/desliga a foto sem apagá-la. */
    showImage: z.boolean(),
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
  face: {
    image: null,
    showImage: true,
    showEyes: true,
    showMouth: true,
    defaultExpression: 'neutral',
  },
  hat: 'none',
  faceAccessory: 'none',
};

/** Valida uma skin recebida; se for inválida, usa a padrão (nunca quebra o jogo). */
export function parseSkin(data: unknown): Skin {
  const result = skinSchema.safeParse(data);
  return result.success ? result.data : DEFAULT_SKIN;
}

/** A foto aparece no boneco? (precisa existir e estar ligada) */
export function isFaceImageVisible(skin: Skin): boolean {
  return skin.face.image !== null && skin.face.showImage;
}

/**
 * Versão da skin para enviar aos outros: a foto desligada não aparece para ninguém,
 * então não vale a pena gastar a rede com ela.
 */
export function skinForSharing(skin: Skin): Skin {
  if (isFaceImageVisible(skin) || skin.face.image === null) return skin;
  return { ...skin, face: { ...skin.face, image: null } };
}

/** Duas skins são iguais? (usado para não reenviar a mesma skin pela rede) */
export function isSameSkin(a: Skin, b: Skin): boolean {
  return (
    a.bodyColor.toLowerCase() === b.bodyColor.toLowerCase() &&
    a.handColor.toLowerCase() === b.handColor.toLowerCase() &&
    a.hat === b.hat &&
    a.faceAccessory === b.faceAccessory &&
    a.face.image === b.face.image &&
    a.face.showImage === b.face.showImage &&
    a.face.showEyes === b.face.showEyes &&
    a.face.showMouth === b.face.showMouth &&
    a.face.defaultExpression === b.face.defaultExpression
  );
}
