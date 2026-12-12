import { describe, expect, it } from 'vitest';
import { EXPRESSIONS, FACE_ACCESSORIES, HATS } from './catalog';
import {
  DEFAULT_SKIN,
  MAX_FACE_IMAGE_BYTES,
  isFaceImageVisible,
  isSameSkin,
  parseSkin,
  skinForSharing,
  skinSchema,
  type Skin,
} from './skin';

const PHOTO = 'data:image/webp;base64,UklGRkAAAABXRUJQVlA4IDQAAAA=';
const withImage = (image: string, showImage = true): Skin => ({
  ...DEFAULT_SKIN,
  face: { ...DEFAULT_SKIN.face, image, showImage },
});

describe('skin', () => {
  it('a skin padrão é válida', () => {
    expect(skinSchema.safeParse(DEFAULT_SKIN).success).toBe(true);
  });

  it('aceita uma skin personalizada', () => {
    const skin = { ...DEFAULT_SKIN, hat: 'crown', faceAccessory: 'monocle', bodyColor: '#FF006E' };
    expect(parseSkin(skin)).toEqual(skin);
  });

  it('aceita foto em WebP, PNG ou JPEG', () => {
    for (const type of ['webp', 'png', 'jpeg']) {
      const skin = withImage(PHOTO.replace('webp', type));
      expect(skinSchema.safeParse(skin).success).toBe(true);
    }
  });

  it('usa a skin padrão quando recebe dados inválidos', () => {
    expect(parseSkin({ ...DEFAULT_SKIN, hat: 'chapeu-que-nao-existe' })).toEqual(DEFAULT_SKIN);
    expect(parseSkin({ ...DEFAULT_SKIN, bodyColor: 'azul' })).toEqual(DEFAULT_SKIN);
    expect(parseSkin(null)).toEqual(DEFAULT_SKIN);
  });

  it.each([
    ['link externo', 'https://exemplo.com/a.png'],
    ['SVG', 'data:image/svg+xml;base64,PHN2Zz4='],
    ['texto que não é base64', 'data:image/png;base64,<script>'],
    ['grande demais', `data:image/png;base64,${'A'.repeat(MAX_FACE_IMAGE_BYTES)}`],
  ])('rejeita imagem inválida: %s', (_, image) => {
    expect(skinSchema.safeParse(withImage(image)).success).toBe(false);
  });
});

describe('foto do rosto', () => {
  it('só aparece se existir e estiver ligada', () => {
    expect(isFaceImageVisible(DEFAULT_SKIN)).toBe(false);
    expect(isFaceImageVisible(withImage(PHOTO))).toBe(true);
    expect(isFaceImageVisible(withImage(PHOTO, false))).toBe(false);
  });

  it('a foto desligada não é enviada aos outros jogadores', () => {
    expect(skinForSharing(withImage(PHOTO, false)).face.image).toBeNull();
    expect(skinForSharing(withImage(PHOTO))).toEqual(withImage(PHOTO));
  });

  it('compara skins pelo conteúdo', () => {
    expect(isSameSkin(withImage(PHOTO), withImage(PHOTO))).toBe(true);
    expect(isSameSkin(withImage(PHOTO), withImage(PHOTO, false))).toBe(false);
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
