import type { Vec3 } from '../../seating';
import { naturalFingers, type HandGesture, type Side } from './hands';
import type { HandTarget, RigPose } from './rigTargets';
import { lerpVec, normalize } from './vec3';

/** Contas comuns às poses do boneco (ações à toa, emotes). */

export const DOWN: Vec3 = [0, -1, 0];
export const UP: Vec3 = [0, 1, 0];
export const FORWARD: Vec3 = [0, 0, 1];
export const BACKWARD: Vec3 = [0, 0, -1];

/** Alvo de uma mão. Sem `fingers`, os dedos apontam para longe do corpo. */
export function hand(
  wrist: Vec3,
  palm: Vec3,
  options: { readonly fingers?: Vec3; readonly gesture?: HandGesture } = {},
): HandTarget {
  return { wrist, palm, ...options };
}

/** Os dedos da mão, mesmo quando o alvo não diz (aí apontam para longe do corpo). */
export function fingersOf(target: HandTarget, side: Side): Vec3 {
  return target.fingers ?? naturalFingers(target.wrist, side);
}

/** Mistura duas poses (`weight` 0 = `from`, 1 = `to`). O gesto troca na metade do caminho. */
export function blendPoses(from: RigPose, to: RigPose, weight: number): RigPose {
  return {
    left: blendHand(from.left, to.left, weight, 1),
    right: blendHand(from.right, to.right, weight, -1),
    headYaw: mix(from.headYaw, to.headYaw, weight),
    headPitch: mix(from.headPitch, to.headPitch, weight),
    headRoll: mix(from.headRoll, to.headRoll, weight),
    bodyYaw: mix(from.bodyYaw, to.bodyYaw, weight),
    cardsInHand: mix(from.cardsInHand, to.cardsInHand, weight),
    shake: mix(from.shake, to.shake, weight),
  };
}

function blendHand(from: HandTarget, to: HandTarget, weight: number, side: Side): HandTarget {
  const hasAim = from.fingers !== undefined || to.fingers !== undefined;
  const gesture = weight > 0.5 ? to.gesture : from.gesture;
  return {
    wrist: lerpVec(from.wrist, to.wrist, weight),
    palm: lerpVec(from.palm, to.palm, weight),
    ...(hasAim && {
      fingers: normalize(lerpVec(fingersOf(from, side), fingersOf(to, side), weight)),
    }),
    ...(gesture && { gesture }),
  };
}

export function mix(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

/** Curva suave de 0 a 1 entre `edge0` e `edge1`. */
export function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Peso de uma ação com começo e fim (0 a 1): entra e sai suavemente em `edge` do tempo,
 * para a pose não pular de uma vez para a ação e de volta.
 */
export function envelope(progress: number, edge: number): number {
  const ramp = Math.max(0, Math.min(1, progress / edge, (1 - progress) / edge));
  return ramp * ramp * (3 - 2 * ramp);
}
