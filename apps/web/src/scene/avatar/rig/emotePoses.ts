import type { HandEmoteId } from '@cah/customization';
import { TABLE_HEIGHT } from '../../seating';
import { aimPose, type Aim } from './emoteAim';
import { BACKWARD, DOWN, FORWARD, UP, blendPoses, envelope, hand, smoothstep } from './poseMath';
import type { RigPose } from './rigTargets';

/**
 * Gestos dos emotes de mão (RE-02). Cada um é uma pose "cheia" que se mistura com a pose de
 * base pelo peso do momento, como as ações à toa. Espaço do boneco: a frente é +Z, o lado +X
 * é a esquerda dele e a mão direita fica em -X.
 */

export interface HandEmotePlayback {
  readonly id: HandEmoteId;
  /** 0 no começo do emote, 1 no fim. */
  readonly progress: number;
  /** Para onde o jogador mirou o emote. */
  readonly aim: Aim;
}

/** Gestos que sobem ou descem conforme a altura do alvo (os outros só giram para ele). */
const FOLLOWS_PITCH: ReadonlySet<HandEmoteId> = new Set([
  'point',
  'middle-finger',
  'thumbs-up',
  'thumbs-down',
  'wave',
]);

/** Fração do emote usada para entrar e sair da pose (mais rápido que as ações à toa). */
const EMOTE_EDGE = 0.12;
/** Altura das mãos na frente do peito e do rosto. */
const CHEST_Y = 0.9;
const FACE_Y = 0.95;
/** Distância das mãos para a frente do corpo. */
const REACH_Z = 0.45;
/** Soco na mesa: ritmo das batidas (rad/s), altura que os punhos sobem e a tremida. */
const SLAM_SPEED = 6;
const SLAM_LIFT = 0.25;
/** Quão rápido a tremida some depois de cada batida (maior = some mais rápido). */
const SLAM_SHAKE_DECAY = 7;
/**
 * Atraso entre o punho-alvo tocar a mesa e o punho desenhado chegar lá (o rig persegue o alvo
 * com suavidade). Sem isso, o boneco tremeria um pouco antes da batida.
 */
const SLAM_IMPACT_LAG = 0.08;

/** A pose de base com o emote por cima. */
export function withHandEmote(base: RigPose, emote: HandEmotePlayback, time: number): RigPose {
  // O gesto é desenhado olhando para a frente (sem o olhar atual) e depois virado para a mira.
  const forward = emoteTarget({ ...base, headYaw: 0, bodyYaw: 0 }, emote, time);
  const target = aimPose(forward, emote.aim, FOLLOWS_PITCH.has(emote.id));
  return blendPoses(base, target, envelope(emote.progress, EMOTE_EDGE));
}

function emoteTarget(base: RigPose, { id, progress }: HandEmotePlayback, time: number): RigPose {
  const still = { ...base, cardsInHand: 0 };
  switch (id) {
    case 'thumbs-up':
      return {
        ...still,
        // Palma para dentro e dedos para a frente: o polegar fica para cima.
        right: hand([-0.16, CHEST_Y + Math.sin(time * 6) * 0.015, REACH_Z], [1, 0, 0], {
          fingers: [0, 0.25, 1],
          gesture: 'thumb',
        }),
        headRoll: 0.12,
      };
    case 'thumbs-down':
      return {
        ...still,
        // Palma para fora: o polegar fica para baixo.
        right: hand([-0.16, 0.85 - Math.abs(Math.sin(time * 5)) * 0.03, REACH_Z], [-1, 0, 0], {
          fingers: [0, 0.25, 1],
          gesture: 'thumb',
        }),
        headPitch: base.headPitch + 0.1,
      };
    case 'clap': {
      const gap = 0.012 + (0.5 + 0.5 * Math.cos(time * 16)) * 0.07;
      const fingers = { fingers: [0, 0.75, 0.65] as const };
      return {
        ...still,
        left: hand([gap, FACE_Y, 0.42], [-1, 0, 0], fingers),
        right: hand([-gap, FACE_Y, 0.42], [1, 0, 0], fingers),
        headPitch: -0.1,
      };
    }
    case 'facepalm':
      return {
        ...still,
        right: hand([-0.03, 0.86, 0.4], BACKWARD, { fingers: [0.1, 1, 0.1] }),
        headPitch: 0.35,
        headYaw: Math.sin(time * 3) * 0.15,
      };
    case 'wave':
      return {
        ...still,
        right: hand([-0.36 + Math.sin(time * 10) * 0.06, 1.1, 0.2], FORWARD, { fingers: UP }),
        headRoll: 0.1,
      };
    case 'point': {
      const laugh = Math.abs(Math.sin(time * 14)) * 0.02;
      return {
        ...still,
        right: hand([-0.1, FACE_Y + laugh, 0.5], DOWN, {
          fingers: [0.05, 0.15, 1],
          gesture: 'point',
        }),
        // A outra mão segura a barriga de tanto rir.
        left: hand([0.16, 0.65 + laugh, 0.36], BACKWARD, { fingers: [-1, 0.2, 0.2] }),
        headPitch: -0.15,
        headRoll: Math.sin(time * 9) * 0.1,
      };
    }
    case 'slam': {
      const lift =
        TABLE_HEIGHT + 0.05 + Math.sqrt(Math.abs(Math.sin(time * SLAM_SPEED))) * SLAM_LIFT;
      const fist = { fingers: [0, 0.3, 1] as const, gesture: 'fist' as const };
      return {
        ...still,
        left: hand([0.18, lift, 0.5], DOWN, fist),
        right: hand([-0.18, lift, 0.5], DOWN, fist),
        headPitch: base.headPitch + 0.2,
        shake: slamShake(time),
      };
    }
    case 'chefs-kiss': {
      // Junta os dedos na boca e depois "solta o beijo" para o alto.
      const release = smoothstep(0.45, 0.6, progress);
      const kiss = hand([-0.02, 0.92, 0.42], BACKWARD, { fingers: [0, 1, 0.2], gesture: 'pinch' });
      const fling = hand([-0.3, 1.08, 0.55], FORWARD, { fingers: [-0.4, 1, 0.3] });
      return {
        ...blendPoses({ ...still, right: kiss }, { ...still, right: fling }, release),
        headPitch: -0.1,
      };
    }
    case 'shrug':
      return {
        ...still,
        left: hand([0.42, 0.88, 0.22], UP, { fingers: [1, 0.3, 0.6] }),
        right: hand([-0.42, 0.88, 0.22], UP, { fingers: [-1, 0.3, 0.6] }),
        headRoll: 0.2,
        headPitch: -0.05,
      };
    case 'think':
      return {
        ...still,
        right: hand([-0.04, 0.83, 0.33], [0, 1, 0.3], { gesture: 'fist' }),
        headYaw: base.headYaw + 0.15,
        headPitch: base.headPitch + 0.05,
        headRoll: 0.1,
      };
    case 'money':
      return {
        ...still,
        // Uma mão aberta para cima "recebe"; a outra esfrega os dedos em cima dela.
        left: hand([0.06, 0.82, REACH_Z], UP, { fingers: [-0.3, 0.2, 1] }),
        right: hand([-0.06 + Math.sin(time * 12) * 0.03, CHEST_Y, REACH_Z], DOWN, {
          fingers: [0.2, 0.2, 1],
          gesture: 'pinch',
        }),
        headPitch: base.headPitch - 0.05,
      };
    case 'middle-finger': {
      const shake = Math.sin(time * 18) * 0.01;
      const bird = { fingers: [0, 1, 0.25] as const, gesture: 'middle' as const };
      // Palma para o próprio rosto: quem está na frente vê as costas da mão.
      return {
        ...still,
        left: hand([0.16, 0.98 + shake, REACH_Z], BACKWARD, bird),
        right: hand([-0.16, 0.98 - shake, REACH_Z], BACKWARD, bird),
        headPitch: -0.1,
        headRoll: -0.1,
      };
    }
  }
}

/**
 * Tremida do soco na mesa: forte logo depois de cada batida, sumindo até a próxima.
 * Os punhos tocam a mesa quando `sin(tempo × ritmo)` passa por zero, a cada π de fase.
 */
export function slamShake(time: number): number {
  const phase = ((time - SLAM_IMPACT_LAG) * SLAM_SPEED) % Math.PI;
  const sinceImpact = (phase < 0 ? phase + Math.PI : phase) / SLAM_SPEED;
  return Math.exp(-sinceImpact * SLAM_SHAKE_DECAY);
}
