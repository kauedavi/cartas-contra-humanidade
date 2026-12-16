import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import type { Vec3 } from '../seating';
import { createGlitchSign, type GlitchLook } from './glitchSign';

interface GlitchCount3DProps extends GlitchLook {
  /** Centro do número. */
  position: Vec3;
}

/**
 * Número flutuante "com defeito", sempre virado para a câmera: pisca com separação de cores,
 * fatias que escorregam e linhas de varredura, como uma tela com interferência. Surge crescendo
 * e dá um pulo cada vez que o número muda.
 */
export function GlitchCount3D({ position, ...look }: GlitchCount3DProps) {
  const sign = useMemo(() => createGlitchSign(), []);
  useEffect(() => () => sign.dispose(), [sign]);

  useFrame(({ clock }, delta) => {
    sign.update(delta, clock.elapsedTime, look);
  });

  return (
    <group position={position}>
      <primitive object={sign.sprite} />
    </group>
  );
}
