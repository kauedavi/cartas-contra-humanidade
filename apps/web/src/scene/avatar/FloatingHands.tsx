import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { CapsuleGeometry, MathUtils, SphereGeometry, type Group } from 'three';
import { HANDS_Y, HEAD_Y } from './dimensions';

/** Pose das mãos: paradas flutuando ou levantadas comemorando. */
export type HandsPose = 'idle' | 'celebrate';

// Geometrias compartilhadas por todas as mãos.
const PALM_GEOMETRY = new SphereGeometry(0.06, 20, 14);
const FINGER_GEOMETRY = new CapsuleGeometry(0.018, 0.045, 4, 10);
const THUMB_GEOMETRY = new CapsuleGeometry(0.017, 0.035, 4, 10);

/** Três dedos + polegar (mão de desenho animado): [x, y, inclinação]. */
const FINGERS: readonly (readonly [number, number, number])[] = [
  [-0.034, 0.07, 0.25],
  [0, 0.08, 0],
  [0.034, 0.07, -0.25],
];

const SIDES = [-1, 1] as const;
const IDLE = { x: 0.34, y: HANDS_Y, z: 0.12 };
const CELEBRATE = { x: 0.3, y: HEAD_Y + 0.22, z: 0.05 };
const FOLLOW_SPEED = 8;
const BOB_HEIGHT = 0.025;
const WAVE_SPEED = 12;

interface FloatingHandsProps {
  color: string;
  opacity: number;
  pose: HandsPose;
}

/** As duas mãos flutuantes do peão, que balançam devagar e sobem quando ele comemora. */
export function FloatingHands({ color, opacity, pose }: FloatingHandsProps) {
  const hands = useRef<(Group | null)[]>([]);

  useFrame(({ clock }, delta) => {
    const time = clock.elapsedTime;
    SIDES.forEach((side, index) => {
      const hand = hands.current[index];
      if (!hand) return;
      const target = pose === 'celebrate' ? CELEBRATE : IDLE;
      const bob = Math.sin(time * 2 + index * 1.7) * BOB_HEIGHT;
      hand.position.x = MathUtils.damp(hand.position.x, side * target.x, FOLLOW_SPEED, delta);
      hand.position.y = MathUtils.damp(hand.position.y, target.y + bob, FOLLOW_SPEED, delta);
      hand.position.z = MathUtils.damp(hand.position.z, target.z, FOLLOW_SPEED, delta);
      const wave = pose === 'celebrate' ? Math.sin(time * WAVE_SPEED + index) * 0.5 : 0;
      hand.rotation.z = MathUtils.damp(hand.rotation.z, -side * 0.25 + wave, FOLLOW_SPEED, delta);
    });
  });

  return (
    <group>
      {SIDES.map((side, index) => (
        <group
          key={side}
          ref={(group) => {
            hands.current[index] = group;
          }}
          position={[side * IDLE.x, IDLE.y, IDLE.z]}
        >
          {/* A mão esquerda é a direita espelhada: o polegar fica sempre do lado de dentro. */}
          <group scale-x={-side}>
            <Hand color={color} opacity={opacity} />
          </group>
        </group>
      ))}
    </group>
  );
}

function Hand({ color, opacity }: { color: string; opacity: number }) {
  const material = (
    <meshStandardMaterial
      color={color}
      roughness={0.5}
      transparent={opacity < 1}
      opacity={opacity}
    />
  );
  return (
    <group>
      <mesh geometry={PALM_GEOMETRY} scale={[1, 1, 0.6]}>
        {material}
      </mesh>
      {FINGERS.map(([x, y, tilt]) => (
        <mesh key={x} geometry={FINGER_GEOMETRY} position={[x, y, 0]} rotation-z={tilt}>
          {material}
        </mesh>
      ))}
      <mesh geometry={THUMB_GEOMETRY} position={[0.065, 0.01, 0.01]} rotation-z={-1.1}>
        {material}
      </mesh>
    </group>
  );
}
