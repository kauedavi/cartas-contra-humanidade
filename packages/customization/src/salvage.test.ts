import { describe, expect, it } from 'vitest';
import { salvageSkin } from './salvage';
import { DEFAULT_SKIN, type Skin } from './skin';

const PHOTO = 'data:image/webp;base64,UklGRkAAAABXRUJQVlA4IDQAAAA=';

const SAVED: Skin = {
  bodyColor: '#ff006e',
  handColor: '#222222',
  face: {
    image: PHOTO,
    showImage: true,
    showEyes: false,
    showMouth: true,
    defaultExpression: 'smirk',
  },
  hat: 'crown',
  faceAccessory: 'monocle',
};

const FALLBACK: Skin = { ...DEFAULT_SKIN, bodyColor: '#00e5ff' };

describe('recuperar skin salva', () => {
  it('skin válida volta igual', () => {
    expect(salvageSkin(SAVED, FALLBACK)).toEqual(SAVED);
  });

  it('chapéu que saiu do catálogo vira o reserva, e o resto (com a foto) fica', () => {
    const skin = salvageSkin({ ...SAVED, hat: 'chapeu-que-nao-existe' }, FALLBACK);
    expect(skin).toEqual({ ...SAVED, hat: FALLBACK.hat });
  });

  it('campo que a versão antiga não tinha é completado pelo reserva', () => {
    const oldVersion = {
      bodyColor: SAVED.bodyColor,
      face: SAVED.face,
      hat: SAVED.hat,
      faceAccessory: SAVED.faceAccessory,
    };
    expect(salvageSkin(oldVersion, FALLBACK)).toEqual({ ...SAVED, handColor: FALLBACK.handColor });
  });

  it('foto inválida é descartada sem perder o resto do rosto', () => {
    const face = { ...SAVED.face, image: 'data:image/svg+xml;base64,PHN2Zz4=' };
    const skin = salvageSkin({ ...SAVED, face }, FALLBACK);
    expect(skin.face).toEqual({ ...SAVED.face, image: FALLBACK.face.image });
    expect(skin.hat).toBe(SAVED.hat);
  });

  it('dado que não é uma skin vira o reserva inteiro', () => {
    for (const garbage of [null, 'texto', 42, [SAVED], { face: 'rosto' }]) {
      expect(salvageSkin(garbage, FALLBACK)).toEqual(FALLBACK);
    }
  });
});
