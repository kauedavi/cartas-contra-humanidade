import type { z } from 'zod';
import { skinSchema, type Skin } from './skin';

const fields = skinSchema.shape;
const faceFields = fields.face.shape;

/**
 * Recupera uma skin salva por outra versão do jogo (um campo novo, um chapéu que saiu do
 * catálogo...): cada campo válido é mantido e só os inválidos vêm de `fallback`. Assim uma
 * atualização não apaga a personalização, nem a foto, de ninguém.
 */
export function salvageSkin(data: unknown, fallback: Skin): Skin {
  const whole = skinSchema.safeParse(data);
  if (whole.success) return whole.data;

  const raw = asRecord(data);
  const face = asRecord(raw.face);
  return {
    bodyColor: valueOr(fields.bodyColor, raw.bodyColor, fallback.bodyColor),
    handColor: valueOr(fields.handColor, raw.handColor, fallback.handColor),
    face: {
      image: valueOr(faceFields.image, face.image, fallback.face.image),
      showImage: valueOr(faceFields.showImage, face.showImage, fallback.face.showImage),
      showEyes: valueOr(faceFields.showEyes, face.showEyes, fallback.face.showEyes),
      showMouth: valueOr(faceFields.showMouth, face.showMouth, fallback.face.showMouth),
      defaultExpression: valueOr(
        faceFields.defaultExpression,
        face.defaultExpression,
        fallback.face.defaultExpression,
      ),
    },
    hat: valueOr(fields.hat, raw.hat, fallback.hat),
    faceAccessory: valueOr(fields.faceAccessory, raw.faceAccessory, fallback.faceAccessory),
  };
}

function valueOr<T>(schema: z.ZodType<T>, value: unknown, fallback: T): T {
  const result = schema.safeParse(value);
  return result.success ? result.data : fallback;
}

function asRecord(value: unknown): Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : {};
}
