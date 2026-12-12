import type { Vec3 } from '../../seating';
import { ARM_LENGTHS, SHOULDER } from '../dimensions';
import { reachableWrist, solveElbow } from './armIk';
import type { RigPose } from './rigTargets';
import { lerpVec } from './vec3';

/** Lado do boneco: 1 = esquerda dele (+X), -1 = direita (-X). */
export type Side = 1 | -1;

/** Um braço resolvido, pronto para desenhar. */
export interface ArmState {
  readonly shoulder: Vec3;
  readonly elbow: Vec3;
  readonly wrist: Vec3;
  readonly palm: Vec3;
}

/**
 * Estado animado de um boneco. A cada quadro, `step` aproxima a pose atual da pose-alvo
 * (sem trancos) e resolve os cotovelos. Os pedaços do boneco só leem `pose` e `arm(lado)`.
 */
export interface AvatarRig {
  step(target: RigPose, delta: number): void;
  readonly pose: RigPose;
  arm(side: Side): ArmState;
}

/** Velocidades de perseguição (maior = mais rápido). */
const HAND_SPEED = 7;
const HEAD_SPEED = 5;
const CARDS_SPEED = 4;
/** O cotovelo dobra para fora, um pouco para baixo e para trás. */
const ELBOW_POLE = { out: 1, down: -0.6, back: -0.5 } as const;

/** Cria o rig já parado na pose `initial` (os pedaços podem ler antes do primeiro `step`). */
export function createAvatarRig(initial: RigPose): AvatarRig {
  let pose = initial;
  let arms = solveArms(initial);

  return {
    step(target, delta) {
      pose = approach(pose, target, delta);
      arms = solveArms(pose);
    },
    get pose() {
      return pose;
    },
    arm(side) {
      return side === 1 ? arms.left : arms.right;
    },
  };
}

function solveArms(pose: RigPose): { left: ArmState; right: ArmState } {
  return {
    left: solveArm(1, pose.left.wrist, pose.left.palm),
    right: solveArm(-1, pose.right.wrist, pose.right.palm),
  };
}

function solveArm(side: Side, wristTarget: Vec3, palm: Vec3): ArmState {
  const shoulder: Vec3 = [side * SHOULDER.x, SHOULDER.y, SHOULDER.z];
  const pole: Vec3 = [side * ELBOW_POLE.out, ELBOW_POLE.down, ELBOW_POLE.back];
  const elbow = solveElbow(shoulder, wristTarget, ARM_LENGTHS, pole);
  const wrist = reachableWrist(elbow, wristTarget, ARM_LENGTHS.lower);
  return { shoulder, elbow, wrist, palm };
}

/** Aproxima a pose atual da pose-alvo, cada parte na sua velocidade. */
function approach(current: RigPose, target: RigPose, delta: number): RigPose {
  const hand = damping(HAND_SPEED, delta);
  const head = damping(HEAD_SPEED, delta);
  const cards = damping(CARDS_SPEED, delta);
  return {
    left: {
      wrist: lerpVec(current.left.wrist, target.left.wrist, hand),
      palm: lerpVec(current.left.palm, target.left.palm, hand),
    },
    right: {
      wrist: lerpVec(current.right.wrist, target.right.wrist, hand),
      palm: lerpVec(current.right.palm, target.right.palm, hand),
    },
    headYaw: mix(current.headYaw, target.headYaw, head),
    headPitch: mix(current.headPitch, target.headPitch, head),
    headRoll: mix(current.headRoll, target.headRoll, head),
    cardsInHand: mix(current.cardsInHand, target.cardsInHand, cards),
  };
}

/** Quanto andar em direção ao alvo neste quadro (independe da taxa de quadros). */
function damping(speed: number, delta: number): number {
  return 1 - Math.exp(-speed * delta);
}

function mix(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}
