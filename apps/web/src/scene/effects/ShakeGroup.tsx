import { useFrame } from '@react-three/fiber';
import { useRef, type ReactNode } from 'react';
import { MathUtils, type Group } from 'three';
import { shakeAt } from './shake';

/** Quão rápido o tremor começa e acaba (não liga nem desliga de uma vez). */
const RAMP_SPEED = 2.5;

interface ShakeGroupProps {
  /** Força do tremor em metros (0 = parado). */
  amplitude: number;
  children: ReactNode;
}

/**
 * Faz tudo o que está dentro tremer, como num terremoto. Mexer o cenário (e não a câmera)
 * evita brigar com o `CameraRig`, que leva a câmera até o enquadramento a cada quadro.
 */
export function ShakeGroup({ amplitude, children }: ShakeGroupProps) {
  const group = useRef<Group>(null);
  const current = useRef(0);

  useFrame(({ clock }, delta) => {
    current.current = MathUtils.damp(current.current, amplitude, RAMP_SPEED, delta);
    const shaking = group.current;
    if (!shaking) return;
    const time = clock.elapsedTime;
    const force = current.current;
    shaking.position.set(
      shakeAt(time, force, 'x'),
      shakeAt(time, force, 'y'),
      shakeAt(time, force, 'z'),
    );
    shaking.rotation.set(shakeAt(time, force, 'pitch'), 0, shakeAt(time, force, 'roll'));
  });

  return <group ref={group}>{children}</group>;
}
