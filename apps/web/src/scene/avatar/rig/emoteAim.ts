import type { Vec3 } from '../../seating';
import type { Side } from './hands';
import { fingersOf } from './poseMath';
import type { HandTarget, RigPose } from './rigTargets';
import { add, pitchUp, rotateY, sub } from './vec3';

/**
 * Mira dos emotes: o gesto é desenhado olhando para a frente e depois girado para onde o
 * jogador mirou. O corpo vira junto (até um limite), a cabeça olha o alvo e, nos gestos de
 * apontar, a mão sobe ou desce conforme a altura do alvo.
 */

/** Para onde mirar, em radianos (`yaw` positivo = esquerda do boneco; `pitch` positivo = cima). */
export interface Aim {
  readonly yaw: number;
  readonly pitch: number;
}

/** O corpo gira até aqui (≈ 63°); o resto do giro fica por conta dos braços e da cabeça. */
const MAX_BODY_YAW = 1.1;
/** A cabeça e o gesto giram até aqui (≈ 86°): dá para mirar quem está ao lado. */
const MAX_AIM_YAW = 1.5;
const MAX_AIM_PITCH = 0.9;
/** Ponto (na altura do peito) em torno do qual a mão sobe ou desce para mirar. */
const PITCH_PIVOT: Vec3 = [0, 0.9, 0];

/**
 * A pose `forward` (desenhada mirando para a frente) virada para `aim`.
 * `followsPitch`: o gesto acompanha a altura do alvo (apontar, dedo do meio...).
 */
export function aimPose(forward: RigPose, aim: Aim, followsPitch: boolean): RigPose {
  const yaw = clamp(aim.yaw, MAX_AIM_YAW);
  const pitch = followsPitch ? clamp(aim.pitch, MAX_AIM_PITCH) : 0;
  return {
    ...forward,
    left: aimHand(forward.left, 1, yaw, pitch),
    right: aimHand(forward.right, -1, yaw, pitch),
    headYaw: forward.headYaw + yaw,
    // Cabeça: `headPitch` positivo é para baixo.
    headPitch: forward.headPitch - pitch,
    bodyYaw: clamp(yaw, MAX_BODY_YAW),
  };
}

function aimHand(target: HandTarget, side: Side, yaw: number, pitch: number): HandTarget {
  const fingers = fingersOf(target, side);
  const raised = add(PITCH_PIVOT, pitchUp(sub(target.wrist, PITCH_PIVOT), pitch));
  return {
    ...target,
    wrist: rotateY(raised, yaw),
    palm: rotateY(pitchUp(target.palm, pitch), yaw),
    fingers: rotateY(pitchUp(fingers, pitch), yaw),
  };
}

function clamp(value: number, limit: number): number {
  return Math.min(limit, Math.max(-limit, value));
}
