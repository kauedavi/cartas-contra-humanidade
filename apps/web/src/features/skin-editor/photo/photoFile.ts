import { FACE_IMAGE_SIZE, MAX_FACE_IMAGE_BYTES } from '@cah/customization';
import { cropTransform, type CropState } from './cropMath';

/** Formatos aceitos no envio da foto (RP-02). */
export const ACCEPTED_PHOTO_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
/** Fotos maiores que isso nem são abertas (o celular manda fotos enormes). */
const MAX_PHOTO_FILE_BYTES = 20 * 1024 * 1024;
/** Qualidades tentadas, da melhor para a menor, até a imagem caber no limite. */
const QUALITIES = [0.9, 0.8, 0.65, 0.5, 0.35] as const;

export type PhotoLoadResult =
  | { readonly ok: true; readonly image: HTMLImageElement }
  | {
      readonly ok: false;
      readonly reason: 'wrong-type' | 'too-big' | 'unreadable' | 'download-failed';
    };

function isAcceptedType(type: string): boolean {
  return ACCEPTED_PHOTO_TYPES.some((accepted) => accepted === type);
}

/**
 * Baixa a imagem de um link e a abre como se fosse um arquivo enviado (mesmas regras).
 * Muitos sites não deixam outros sites baixarem suas imagens (CORS): aí dá `download-failed`.
 * O link fica só neste navegador; pela rede vai apenas a foto já recortada.
 */
export async function loadPhotoUrl(url: URL): Promise<PhotoLoadResult> {
  try {
    const response = await fetch(url, {
      mode: 'cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
    if (!response.ok) return { ok: false, reason: 'download-failed' };
    const declaredSize = Number(response.headers.get('content-length') ?? 0);
    if (declaredSize > MAX_PHOTO_FILE_BYTES) return { ok: false, reason: 'too-big' };
    return await loadPhotoFile(await response.blob());
  } catch {
    return { ok: false, reason: 'download-failed' };
  }
}

/** Abre o arquivo (ou a imagem baixada) como imagem. */
export function loadPhotoFile(file: Blob): Promise<PhotoLoadResult> {
  if (!isAcceptedType(file.type)) return Promise.resolve({ ok: false, reason: 'wrong-type' });
  if (file.size > MAX_PHOTO_FILE_BYTES) return Promise.resolve({ ok: false, reason: 'too-big' });

  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ ok: true, image });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ ok: false, reason: 'unreadable' });
    };
    image.src = url;
  });
}

/** Desenha a foto recortada num canvas de `size` pixels. */
export function drawCrop(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  crop: CropState,
  size: number,
): void {
  const { centerX, centerY, scale, radians } = cropTransform(crop, image, size);
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(radians);
  ctx.scale(scale, scale);
  ctx.drawImage(image, -image.width / 2, -image.height / 2);
  ctx.restore();
}

/**
 * Gera a imagem final do rosto: 256×256, em WebP (ou JPEG, se o navegador não gerar WebP),
 * diminuindo a qualidade até caber no limite da rede. `null` se não couber de jeito nenhum.
 */
export function exportFacePhoto(image: HTMLImageElement, crop: CropState): string | null {
  const canvas = document.createElement('canvas');
  canvas.width = FACE_IMAGE_SIZE;
  canvas.height = FACE_IMAGE_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  // Fundo branco: no JPEG (sem transparência), sobras da rotação não ficam pretas.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, FACE_IMAGE_SIZE, FACE_IMAGE_SIZE);
  drawCrop(ctx, image, crop, FACE_IMAGE_SIZE);

  for (const type of ['image/webp', 'image/jpeg'] as const) {
    for (const quality of QUALITIES) {
      const dataUrl = canvas.toDataURL(type, quality);
      if (!dataUrl.startsWith(`data:${type}`)) break; // formato não suportado: tenta o próximo
      if (dataUrl.length <= MAX_FACE_IMAGE_BYTES) return dataUrl;
    }
  }
  return null;
}
