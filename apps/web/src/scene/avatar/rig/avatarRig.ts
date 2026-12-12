import type { Vec3 } from '../../seating';
import { HAND_ANCHOR } from '../dimensions';
import type { RigPose } from './rigTargets';
import { lerpVec, normalize, sub } from './vec3';

/** Lado do boneco: 1 = esquerda dele (+X), -1 = direita (-X). */
export type Side = 1 | -1;

/** Uma mão pronta para desenhar. */
export interface HandState {
  readonly wrist: Vec3;
  readonly palm: Vec3;
  /** Para onde os dedos apontam (para longe da âncora no corpo). */
  readonly fingers: Vec3;
}

/**
 * Estado animado de um boneco. A cada quadro, `step` aproxima a pose atual da pose-alvo
 * (sem trancos). Os pedaços do boneco só leem `pose` e `hand(lado)`.
 */
export interface AvatarRig {
  step(target: RigPose, delta: number): void;
  readonly pose: RigPose;
  hand(side: Side): HandState;
}

/** Velocidades de perseguição (maior = mais rápido). */
const HAND_SPEED = 7;
const HEAD_SPEED = 5;
const CARDS_SPEED = 4;

/** Cria o rig já parado na pose `initial` (os pedaços podem ler antes do primeiro `step`). */
export function createAvatarRig(initial: RigPose): AvatarRig {
  let pose = initial;
  return {
    step(target, delta) {
      pose = approach(pose, target, delta);
    },
    get pose() {
      return pose;
    },
    hand(side) {
      const { wrist, palm } = side === 1 ? pose.left : pose.right;
      const anchor: Vec3 = [side * HAND_ANCHOR.x, HAND_ANCHOR.y, HAND_ANCHOR.z];
      return { wrist, palm, fingers: normalize(sub(wrist, anchor)) };
    },
  };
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
