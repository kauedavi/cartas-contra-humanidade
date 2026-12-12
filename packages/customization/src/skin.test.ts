import { describe, expect, it } from 'vitest';
import { EXPRESSIONS, FACE_ACCESSORIES, HATS } from './catalog';
import { DEFAULT_SKIN, parseSkin, skinSchema } from './skin';

describe('skin', () => {
  it('a skin padrão é válida', () => {
    expect(skinSchema.safeParse(DEFAULT_SKIN).success).toBe(true);
  });

  it('aceita uma skin personalizada', () => {
    const skin = { ...DEFAULT_SKIN, hat: 'crown', faceAccessory: 'monocle', bodyColor: '#FF006E' };
    expect(parseSkin(skin)).toEqual(skin);
  });

  it('usa a skin padrão quando recebe dados inválidos', () => {
    expect(parseSkin({ ...DEFAULT_SKIN, hat: 'chapeu-que-nao-existe' })).toEqual(DEFAULT_SKIN);
    expect(parseSkin({ ...DEFAULT_SKIN, bodyColor: 'azul' })).toEqual(DEFAULT_SKIN);
    expect(parseSkin(null)).toEqual(DEFAULT_SKIN);
  });

  it('rejeita imagem que não é data URL de imagem', () => {
    const skin = {
      ...DEFAULT_SKIN,
      face: { ...DEFAULT_SKIN.face, image: 'https://exemplo.com/a.png' },
    };
    expect(skinSchema.safeParse(skin).success).toBe(false);
  });
});

describe('catálogo', () => {
  it.each([
    ['expressões', EXPRESSIONS],
    ['chapéus', HATS],
    ['acessórios', FACE_ACCESSORIES],
  ])('%s têm ids únicos', (_, items) => {
    const ids = items.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
