import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { Matrix4, Vector3, type Group, type Object3D } from 'three';
import { HAND_SCALE } from './dimensions';
import { HandModel } from './HandModel';
import type { AvatarRig, HandState, Side } from './rig/avatarRig';
import { cross, normalize, withoutComponent } from './rig/vec3';

const SIDES: readonly Side[] = [1, -1];
// Objetos de apoio reaproveitados a cada quadro (nada de criar objetos dentro do useFrame).
const basis = new Matrix4();
const axisX = new Vector3();
const axisY = new Vector3();
const axisZ = new Vector3();

interface HandsProps {
  rig: AvatarRig;
  color: string;
  opacity: number;
}

/** As duas mãos flutuantes (sem braços), que seguem o rig. */
export function Hands(props: HandsProps) {
  return (
    <group>
      {SIDES.map((side) => (
        <FloatingHand key={side} side={side} {...props} />
      ))}
    </group>
  );
}

function FloatingHand({ side, rig, color, opacity }: HandsProps & { side: Side }) {
  const hand = useRef<Group>(null);

  useFrame(() => {
    if (hand.current) placeHand(hand.current, rig.hand(side));
  });

  return (
    <group ref={hand}>
      {/* Espelha a mão esquerda: o polegar fica sempre do lado de dentro. */}
      <group scale={[-side * HAND_SCALE, HAND_SCALE, HAND_SCALE]}>
        <HandModel color={color} opacity={opacity} readGesture={() => rig.hand(side).gesture} />
      </group>
    </group>
  );
}

/** Põe a mão no lugar, com os dedos para `fingers` e a palma virada para `palm`. */
function placeHand(hand: Object3D, { wrist, palm, fingers }: HandState) {
  const palmFacing = normalize(withoutComponent(palm, fingers), [0, 0, 1]);
  axisX.set(...cross(fingers, palmFacing));
  axisY.set(...fingers);
  axisZ.set(...palmFacing);
  basis.makeBasis(axisX, axisY, axisZ);
  hand.position.set(...wrist);
  hand.quaternion.setFromRotationMatrix(basis);
}
