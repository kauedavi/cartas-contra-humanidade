import type { Vec3 } from '../../seating';
import type { HandGesture, Side } from './hands';
import { fingersOf, mix } from './poseMath';
import type { HandTarget, RigPose } from './rigTargets';
import { lerpVec, normalize } from './vec3';

export type { Side } from './hands';

/** Uma mão pronta para desenhar. */
export interface HandState {
  readonly wrist: Vec3;
  readonly palm: Vec3;
  /** Para onde os dedos apontam. */
  readonly fingers: Vec3;
  readonly gesture: HandGesture;
}

/** Pose com as mãos completas (dedos e gesto sempre definidos). */
export interface ResolvedPose extends RigPose {
  readonly left: HandState;
  readonly right: HandState;
}

/**
 * Estado animado de um boneco. A cada quadro, `step` aproxima a pose atual da pose-alvo
 * (sem trancos). Os pedaços do boneco só leem `pose` e `hand(lado)`.
 */
export interface AvatarRig {
  step(target: RigPose, delta: number): void;
  readonly pose: ResolvedPose;
  hand(side: Side): HandState;
}

/** Velocidades de perseguição (maior = mais rápido). */
const HAND_SPEED = 7;
const HEAD_SPEED = 5;
const CARDS_SPEED = 4;
/** O corpo é mais pesado que a cabeça: gira um pouco mais devagar. */
const BODY_SPEED = 4;

/** Cria o rig já parado na pose `initial` (os pedaços podem ler antes do primeiro `step`). */
export function createAvatarRig(initial: RigPose): AvatarRig {
  let pose = resolvePose(initial);
  return {
    step(target, delta) {
      pose = approach(pose, resolvePose(target), delta);
    },
    get pose() {
      return pose;
    },
    hand: (side) => (side === 1 ? pose.left : pose.right),
  };
}

function resolvePose(pose: RigPose): ResolvedPose {
  return { ...pose, left: resolveHand(pose.left, 1), right: resolveHand(pose.right, -1) };
}

function resolveHand(target: HandTarget, side: Side): HandState {
  return {
    wrist: target.wrist,
    palm: target.palm,
    fingers: fingersOf(target, side),
    gesture: target.gesture ?? 'open',
  };
}

/** Aproxima a pose atual da pose-alvo, cada parte na sua velocidade. */
function approach(current: ResolvedPose, target: ResolvedPose, delta: number): ResolvedPose {
  const hand = damping(HAND_SPEED, delta);
  const head = damping(HEAD_SPEED, delta);
  const cards = damping(CARDS_SPEED, delta);
  const body = damping(BODY_SPEED, delta);
  return {
    left: approachHand(current.left, target.left, hand),
    right: approachHand(current.right, target.right, hand),
    headYaw: mix(current.headYaw, target.headYaw, head),
    headPitch: mix(current.headPitch, target.headPitch, head),
    headRoll: mix(current.headRoll, target.headRoll, head),
    bodyYaw: mix(current.bodyYaw, target.bodyYaw, body),
    cardsInHand: mix(current.cardsInHand, target.cardsInHand, cards),
    shake: target.shake,
  };
}

/** O gesto muda na hora: quem desenha a mão é que dobra os dedos aos poucos. */
function approachHand(current: HandState, target: HandState, t: number): HandState {
  return {
    wrist: lerpVec(current.wrist, target.wrist, t),
    palm: lerpVec(current.palm, target.palm, t),
    fingers: normalize(lerpVec(current.fingers, target.fingers, t)),
    gesture: target.gesture,
  };
}

/** Quanto andar em direção ao alvo neste quadro (independe da taxa de quadros). */
function damping(speed: number, delta: number): number {
  return 1 - Math.exp(-speed * delta);
}
