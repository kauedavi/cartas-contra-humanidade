import { describe, expect, it } from 'vitest';
import {
  INITIAL_CROP,
  MAX_ZOOM,
  MIN_ZOOM,
  cropTransform,
  panCrop,
  rotateCrop,
  zoomCrop,
} from './cropMath';

describe('recorte da foto', () => {
  it('no início, a foto cobre o recorte pelo lado menor, centralizada', () => {
    const transform = cropTransform(INITIAL_CROP, { width: 1000, height: 500 }, 256);
    expect(transform).toEqual({ centerX: 128, centerY: 128, scale: 256 / 500, radians: 0 });
  });

  it('o deslocamento é proporcional ao tamanho do recorte (prévia e imagem final batem)', () => {
    const crop = panCrop(INITIAL_CROP, 0.25, -0.1);
    const small = cropTransform(crop, { width: 400, height: 400 }, 100);
    const big = cropTransform(crop, { width: 400, height: 400 }, 400);
    expect(small.centerX / 100).toBeCloseTo(big.centerX / 400);
    expect(small.centerY / 100).toBeCloseTo(big.centerY / 400);
  });

  it('limita o zoom e o deslocamento', () => {
    expect(zoomCrop(INITIAL_CROP, 10).zoom).toBe(MAX_ZOOM);
    expect(zoomCrop(INITIAL_CROP, 0.1).zoom).toBe(MIN_ZOOM);
    expect(panCrop(INITIAL_CROP, 5, -5)).toMatchObject({ offsetX: 0.75, offsetY: -0.75 });
  });

  it('mantém a rotação entre -180° e 180°', () => {
    expect(rotateCrop(INITIAL_CROP, 270).rotation).toBe(-90);
    expect(rotateCrop(INITIAL_CROP, -190).rotation).toBe(170);
    expect(cropTransform(rotateCrop(INITIAL_CROP, 90), { width: 1, height: 1 }, 1).radians).toBe(
      Math.PI / 2,
    );
  });
});
