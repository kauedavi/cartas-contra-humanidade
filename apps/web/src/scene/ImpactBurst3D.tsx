import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { DoubleSide, RingGeometry, type Mesh, type MeshBasicMaterial } from 'three';
import type { Vec3 } from './seating';

const RING_GEOMETRY = new RingGeometry(0.8, 1, 48);
const DURATION_S = 0.9;

interface ImpactBurst3DProps {
  /** Centro da onda, em cima da mesa. */
  position: Vec3;
  color: string;
  /** Raio final da onda, em metros. */
  size: number;
}

/**
 * Onda de luz que se espalha pela mesa e some (efeito curto de carta especial, RUV-8).
 * Toca uma vez ao montar: quem usa troca a `key` para tocar de novo.
 */
export function ImpactBurst3D({ position, color, size }: ImpactBurst3DProps) {
  const ring = useRef<Mesh>(null);
  const material = useRef<MeshBasicMaterial>(null);
  const elapsed = useRef(0);

  useFrame((_, delta) => {
    if (!ring.current || !material.current) return;
    elapsed.current += delta;
    const t = Math.min(1, elapsed.current / DURATION_S);
    const eased = 1 - (1 - t) * (1 - t);
    ring.current.scale.setScalar(Math.max(0.001, eased * size));
    material.current.opacity = 1 - t;
    ring.current.visible = t < 1;
  });

  return (
    <mesh
      ref={ring}
      geometry={RING_GEOMETRY}
      position={[position[0], position[1] + 0.01, position[2]]}
      rotation-x={-Math.PI / 2}
      scale={0.001}
    >
      <meshBasicMaterial
        ref={material}
        color={color}
        toneMapped={false}
        transparent
        depthWrite={false}
        side={DoubleSide}
      />
    </mesh>
  );
}
