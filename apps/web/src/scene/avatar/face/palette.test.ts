import { describe, expect, it } from 'vitest';
import { FACE_COLORS, inkFor, luminanceOf } from './palette';

describe('cor do traço do rosto', () => {
  it('calcula a luminância nos extremos', () => {
    expect(luminanceOf('#000000')).toBe(0);
    expect(luminanceOf('#ffffff')).toBeCloseTo(1);
  });

  it('usa traço claro em corpo escuro e escuro em corpo claro', () => {
    expect(inkFor('#1d1d1d')).toBe(FACE_COLORS.lightInk);
    expect(inkFor('#3a86ff')).toBe(FACE_COLORS.darkInk);
    expect(inkFor('#f1faee')).toBe(FACE_COLORS.darkInk);
  });
});
