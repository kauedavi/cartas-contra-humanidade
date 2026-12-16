import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import type { Vec3 } from '../seating';
import { createFlameEffect, type FlameLook } from './flameEffect';

interface StackFlame3DProps extends FlameLook {
  /** Base da chama: em cima da pilha de descarte. */
  position: Vec3;
}

/**
 * Chama em cima da mesa: fogo virado para a câmera, um brilho redondo na mesa, faíscas subindo
 * e uma luz que tinge o quarto. Cresce, apaga e troca de cor aos poucos. Fica sempre montada
 * (apagada com `strength` 0): assim a luz não entra e sai da cena, o que obrigaria o Three.js a
 * recompilar todos os materiais.
 */
export function StackFlame3D({ position, ...look }: StackFlame3DProps) {
  const flame = useMemo(() => createFlameEffect(), []);
  useEffect(() => () => flame.dispose(), [flame]);

  useFrame(({ clock, camera, viewport }, delta) => {
    flame.update(delta, clock.elapsedTime, camera, viewport.dpr, look);
  });

  return <primitive object={flame.group} position={position} />;
}
