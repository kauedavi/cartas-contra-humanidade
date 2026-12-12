import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { Matrix4, Vector3, type Group, type Mesh, type Object3D } from 'three';
import type { Vec3 } from '../seating';
import { BONE_GEOMETRY, JOINT_GEOMETRY } from './bodyGeometry';
import { HandModel } from './HandModel';
import type { AvatarRig, Side } from './rig/avatarRig';
import { cross, normalize, sub, withoutComponent } from './rig/vec3';
import { SkinMaterial } from './SkinMaterial';

const SIDES: readonly Side[] = [1, -1];
const UP = new Vector3(0, 1, 0);
// Objetos de apoio reaproveitados a cada quadro (nada de criar objetos dentro do useFrame).
const direction = new Vector3();
const basis = new Matrix4();
const axisX = new Vector3();
const axisY = new Vector3();
const axisZ = new Vector3();

interface ArmsProps {
  rig: AvatarRig;
  armColor: string;
  handColor: string;
  opacity: number;
}

/** Os dois braços finos, que seguem o rig (ombro → cotovelo → punho), com as mãos na ponta. */
export function Arms(props: ArmsProps) {
  return (
    <group>
      {SIDES.map((side) => (
        <Arm key={side} side={side} {...props} />
      ))}
    </group>
  );
}

function Arm({ side, rig, armColor, handColor, opacity }: ArmsProps & { side: Side }) {
  const upper = useRef<Mesh>(null);
  const lower = useRef<Mesh>(null);
  const elbow = useRef<Mesh>(null);
  const hand = useRef<Group>(null);

  useFrame(() => {
    const arm = rig.arm(side);
    if (upper.current) placeBone(upper.current, arm.shoulder, arm.elbow);
    if (lower.current) placeBone(lower.current, arm.elbow, arm.wrist);
    elbow.current?.position.set(...arm.elbow);
    if (hand.current) orientHand(hand.current, arm.elbow, arm.wrist, arm.palm);
  });

  return (
    <group>
      <mesh ref={upper} geometry={BONE_GEOMETRY}>
        <SkinMaterial color={armColor} opacity={opacity} />
      </mesh>
      <mesh ref={elbow} geometry={JOINT_GEOMETRY}>
        <SkinMaterial color={armColor} opacity={opacity} />
      </mesh>
      <mesh ref={lower} geometry={BONE_GEOMETRY}>
        <SkinMaterial color={armColor} opacity={opacity} />
      </mesh>
      <group ref={hand}>
        {/* Espelha a mão esquerda: o polegar fica sempre do lado de dentro. */}
        <group scale-x={-side}>
          <HandModel color={handColor} opacity={opacity} />
        </group>
      </group>
    </group>
  );
}

/** Estica e gira um osso (cilindro de altura 1) para ligar `from` a `to`. */
function placeBone(bone: Object3D, from: Vec3, to: Vec3) {
  direction.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const length = direction.length();
  bone.position.set((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2);
  bone.scale.set(1, length, 1);
  bone.quaternion.setFromUnitVectors(UP, direction.normalize());
}

/** Põe a mão no punho, com os dedos seguindo o antebraço e a palma virada para `palm`. */
function orientHand(hand: Object3D, elbow: Vec3, wrist: Vec3, palm: Vec3) {
  const fingers = normalize(sub(wrist, elbow));
  const palmFacing = normalize(withoutComponent(palm, fingers), [0, 0, 1]);
  const side = cross(fingers, palmFacing);
  axisX.set(...side);
  axisY.set(...fingers);
  axisZ.set(...palmFacing);
  basis.makeBasis(axisX, axisY, axisZ);
  hand.position.set(...wrist);
  hand.quaternion.setFromRotationMatrix(basis);
}
