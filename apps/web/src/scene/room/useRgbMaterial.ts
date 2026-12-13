import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { MeshBasicMaterial, type PointLight } from 'three';
import { rgbHueAt } from './rgbCycle';

const SATURATION = 1;
const LIGHTNESS = 0.55;

/**
 * Material de LED que dá a volta no arco-íris (a "luz RGB"). Cada fita tem o seu,
 * porque a cor muda a cada quadro. Com `isAnimated` falso, a cor fica parada.
 * Se vier `light`, a luz acompanha a cor do LED.
 */
export function useRgbMaterial(
  offset: number,
  isAnimated: boolean,
  light?: { readonly current: PointLight | null },
): MeshBasicMaterial {
  const material = useMemo(() => new MeshBasicMaterial({ toneMapped: false }), []);
  useEffect(() => () => material.dispose(), [material]);

  useFrame(({ clock }) => {
    const hue = rgbHueAt(isAnimated ? clock.elapsedTime : 0, offset);
    material.color.setHSL(hue, SATURATION, LIGHTNESS);
    light?.current?.color.setHSL(hue, SATURATION, LIGHTNESS);
  });

  return material;
}
