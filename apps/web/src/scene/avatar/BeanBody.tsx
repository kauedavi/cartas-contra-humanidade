import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group } from 'three';
import { BODY_GEOMETRY, FOOT_GEOMETRY, LEG_GEOMETRY } from './bodyGeometry';
import type { AvatarRig } from './rig/avatarRig';
import { SkinMaterial } from './SkinMaterial';

const HIP_X = 0.11;
const SIDES = [-1, 1] as const;

interface BeanBodyProps {
  color: string;
  opacity: number;
  /** O corpo gira para onde o jogador mira (`bodyYaw` do rig). */
  rig: AvatarRig;
}

/** Corpo em forma de feijão, com perninhas curtas e pés arredondados. A cabeça fica no `Head`. */
export function BeanBody({ color, opacity, rig }: BeanBodyProps) {
  const body = useRef<Group>(null);

  useFrame(() => {
    if (body.current) body.current.rotation.y = rig.pose.bodyYaw;
  });

  return (
    <group ref={body}>
      <mesh geometry={BODY_GEOMETRY}>
        <SkinMaterial color={color} opacity={opacity} />
      </mesh>
      {SIDES.map((side) => (
        <group key={side} position-x={side * HIP_X}>
          <mesh geometry={LEG_GEOMETRY} position-y={0.13}>
            <SkinMaterial color={color} opacity={opacity} />
          </mesh>
          <mesh geometry={FOOT_GEOMETRY} position={[0, 0.04, 0.035]} scale={[1, 0.55, 1.35]}>
            <SkinMaterial color={color} opacity={opacity} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
