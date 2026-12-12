import type { Skin } from '@cah/customization';

/**
 * Alterações da skin feitas no editor. Funções puras: recebem a skin e devolvem uma nova.
 * Chapéu e acessório se desligam escolhendo "Nenhum"; as camadas do rosto, aqui (RP-03).
 */

export type FaceLayer = 'image' | 'eyes' | 'mouth';

export const FACE_LAYERS: readonly { readonly id: FaceLayer; readonly label: string }[] = [
  { id: 'image', label: 'Foto' },
  { id: 'eyes', label: 'Olhos' },
  { id: 'mouth', label: 'Boca' },
];

export function isLayerOn(skin: Skin, layer: FaceLayer): boolean {
  switch (layer) {
    case 'image':
      return skin.face.showImage;
    case 'eyes':
      return skin.face.showEyes;
    case 'mouth':
      return skin.face.showMouth;
  }
}

export function setLayer(skin: Skin, layer: FaceLayer, isOn: boolean): Skin {
  const key = layer === 'image' ? 'showImage' : layer === 'eyes' ? 'showEyes' : 'showMouth';
  return { ...skin, face: { ...skin.face, [key]: isOn } };
}

/** Usa a foto recortada (e liga a camada da foto). */
export function withPhoto(skin: Skin, image: string): Skin {
  return { ...skin, face: { ...skin.face, image, showImage: true } };
}

export function withoutPhoto(skin: Skin): Skin {
  return { ...skin, face: { ...skin.face, image: null } };
}

/** Mãos da mesma cor do corpo. */
export function withMatchingHands(skin: Skin): Skin {
  return { ...skin, handColor: skin.bodyColor };
}
