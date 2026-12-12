import { describe, expect, it } from 'vitest';
import { BODY_COLORS, HATS } from './catalog';
import { randomizeSkin, starterSkin } from './random';
import { DEFAULT_SKIN, skinSchema } from './skin';

/** Sequência fixa de "sorteios" para o teste não depender da sorte. */
const sequence = (...values: number[]) => {
  let index = 0;
  return () => values[index++ % values.length] ?? 0;
};

describe('skins sorteadas', () => {
  it('a skin inicial é a padrão numa cor da paleta', () => {
    const skin = starterSkin(sequence(0.999));
    expect(skin).toEqual({ ...DEFAULT_SKIN, bodyColor: BODY_COLORS.at(-1) });
  });

  it('"Surpreenda-me" sorteia itens válidos e mantém a foto', () => {
    const photo = 'data:image/webp;base64,AAAA';
    const base = { ...DEFAULT_SKIN, face: { ...DEFAULT_SKIN.face, image: photo } };
    for (const value of [0, 0.37, 0.999]) {
      const skin = randomizeSkin(base, sequence(value));
      expect(skinSchema.safeParse(skin).success).toBe(true);
      expect(skin.face.image).toBe(photo);
    }
    expect(randomizeSkin(base, sequence(0.999)).hat).toBe(HATS.at(-1)?.id);
  });
});
