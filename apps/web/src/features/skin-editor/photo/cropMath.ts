/**
 * Recorte da foto do rosto (RP-02): mover, dar zoom e girar.
 *
 * O estado não depende do tamanho do canvas (o deslocamento é uma fração do lado do recorte),
 * então a mesma conta desenha a prévia na tela e a imagem final de 256×256.
 */
export interface CropState {
  /** Deslocamento do centro da foto, em frações do lado do recorte. */
  readonly offsetX: number;
  readonly offsetY: number;
  /** 1 = a foto cobre o recorte exatamente pelo lado menor. */
  readonly zoom: number;
  /** Rotação em graus. */
  readonly rotation: number;
}

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;
/** O centro da foto pode sair até essa fração do recorte (para enquadrar rostos no canto). */
const MAX_OFFSET = 0.75;

export const INITIAL_CROP: CropState = { offsetX: 0, offsetY: 0, zoom: 1, rotation: 0 };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Move a foto; `dx`/`dy` em frações do lado do recorte. */
export function panCrop(crop: CropState, dx: number, dy: number): CropState {
  return {
    ...crop,
    offsetX: clamp(crop.offsetX + dx, -MAX_OFFSET, MAX_OFFSET),
    offsetY: clamp(crop.offsetY + dy, -MAX_OFFSET, MAX_OFFSET),
  };
}

export function zoomCrop(crop: CropState, zoom: number): CropState {
  return { ...crop, zoom: clamp(zoom, MIN_ZOOM, MAX_ZOOM) };
}

/** Gira, mantendo o ângulo entre -180° e 180°. */
export function rotateCrop(crop: CropState, rotation: number): CropState {
  const normalized = ((((rotation + 180) % 360) + 360) % 360) - 180;
  return { ...crop, rotation: normalized };
}

export interface CropTransform {
  readonly centerX: number;
  readonly centerY: number;
  readonly scale: number;
  readonly radians: number;
}

/**
 * Onde e em que escala desenhar a foto num recorte de `size` pixels:
 * no zoom 1, o lado menor da foto ocupa o recorte inteiro (sem sobrar borda).
 */
export function cropTransform(
  crop: CropState,
  image: { readonly width: number; readonly height: number },
  size: number,
): CropTransform {
  const cover = size / Math.max(1, Math.min(image.width, image.height));
  return {
    centerX: size / 2 + crop.offsetX * size,
    centerY: size / 2 + crop.offsetY * size,
    scale: cover * crop.zoom,
    radians: (crop.rotation * Math.PI) / 180,
  };
}
