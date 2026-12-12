import { useEffect, useMemo } from 'react';
import { CanvasTexture, SRGBColorSpace, type Texture } from 'three';
import { FACE_CANVAS_SIZE } from './dimensions';
import { paintFace, type FacePaint } from './face/paintFace';

/**
 * Textura do rosto, redesenhada só quando algo do rosto muda (expressão, foto, camadas...).
 * A textura anterior é liberada da memória de vídeo.
 */
export function useFaceTexture(face: FacePaint): Texture {
  const { expression, image, showEyes, showMouth, ink, decal } = face;
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = FACE_CANVAS_SIZE;
    canvas.height = FACE_CANVAS_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('O navegador não conseguiu desenhar o rosto do boneco.');
    paintFace(ctx, FACE_CANVAS_SIZE, { expression, image, showEyes, showMouth, ink, decal });
    const created = new CanvasTexture(canvas);
    created.colorSpace = SRGBColorSpace;
    created.anisotropy = 4;
    return created;
  }, [expression, image, showEyes, showMouth, ink, decal]);

  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}
