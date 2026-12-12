import { EXPRESSIONS } from '@cah/customization';
import { describe, expect, it } from 'vitest';
import { EXPRESSION_FACES } from './expressionFaces';

describe('rostos das expressões', () => {
  it('toda expressão do catálogo tem um rosto', () => {
    for (const { id } of EXPRESSIONS) expect(EXPRESSION_FACES[id]).toBeDefined();
  });

  it('expressões diferentes têm rostos diferentes', () => {
    const faces = Object.values(EXPRESSION_FACES).map((face) => JSON.stringify(face));
    expect(new Set(faces).size).toBe(faces.length);
  });
});
