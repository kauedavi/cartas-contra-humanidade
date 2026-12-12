import { DEFAULT_SKIN } from '@cah/customization';
import { describe, expect, it } from 'vitest';
import {
  FACE_LAYERS,
  isLayerOn,
  setLayer,
  withMatchingHands,
  withPhoto,
  withoutPhoto,
} from './skinDraft';

const PHOTO = 'data:image/webp;base64,AAAA';

describe('rascunho da skin no editor', () => {
  it('liga e desliga cada camada do rosto sem mexer nas outras', () => {
    for (const { id } of FACE_LAYERS) {
      const off = setLayer(DEFAULT_SKIN, id, false);
      expect(isLayerOn(off, id)).toBe(false);
      const others = FACE_LAYERS.filter((layer) => layer.id !== id);
      for (const other of others) expect(isLayerOn(off, other.id)).toBe(true);
      expect(isLayerOn(setLayer(off, id, true), id)).toBe(true);
    }
  });

  it('enviar uma foto liga a camada da foto; remover apaga a imagem', () => {
    const hidden = setLayer(DEFAULT_SKIN, 'image', false);
    const withImage = withPhoto(hidden, PHOTO);
    expect(withImage.face).toMatchObject({ image: PHOTO, showImage: true });
    expect(withoutPhoto(withImage).face.image).toBeNull();
  });

  it('deixa as mãos da cor do corpo', () => {
    expect(withMatchingHands({ ...DEFAULT_SKIN, bodyColor: '#123456' }).handColor).toBe('#123456');
  });

  it('não altera a skin recebida', () => {
    const original = structuredClone(DEFAULT_SKIN);
    setLayer(DEFAULT_SKIN, 'eyes', false);
    withPhoto(DEFAULT_SKIN, PHOTO);
    expect(DEFAULT_SKIN).toEqual(original);
  });
});
