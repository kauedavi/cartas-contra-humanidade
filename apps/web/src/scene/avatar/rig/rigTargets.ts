import { MOUSE_LOOK_LIMIT } from '../../cameraShot';
import { TABLE_HEIGHT, type Vec3 } from '../../seating';
import { HELD_CARDS_POINT } from '../dimensions';
import {
  IDLE_ACTIONS,
  actionWeight,
  idleActionAt,
  type AvatarPlace,
  type IdleAction,
} from './idleActions';
import { withHandEmote, type HandEmotePlayback } from './emotePoses';
import type { HandGesture } from './hands';
import { DOWN, FORWARD, blendPoses, hand } from './poseMath';

/**
 * Para onde cada mão e a cabeça do boneco QUEREM ir neste instante. Quem anima (`avatarRig`)
 * persegue esses alvos suavemente. Tudo no espaço do boneco: a frente é +Z e o lado +X é a
 * esquerda dele.
 */

/** O que o jogador está fazendo, como chega pela rede (mesmo formato da presença do protocolo). */
export interface AvatarLive {
  /** Mouse na tela, de -1 a 1 (y positivo = para cima). */
  readonly lookX: number;
  readonly lookY: number;
  /** Segurando o leque de cartas ou com elas na mesa. */
  readonly hands: 'holding' | 'resting';
  /** Carta da mão que ele está "levantando" (mouse em cima), ou `null`. */
  readonly hover: number | null;
}

export interface RigInput {
  readonly place: AvatarPlace;
  readonly isCelebrating: boolean;
  readonly live: AvatarLive | null;
  readonly hasCards: boolean;
  /** Faz as ações à toa (falso para quem prefere menos movimento). */
  readonly isFidgeting: boolean;
  readonly time: number;
  readonly seed: number;
  /** Emote de mão em andamento (ausente = nenhum). */
  readonly emote?: HandEmotePlayback | null;
}

export interface HandTarget {
  /** Onde fica o punho. */
  readonly wrist: Vec3;
  /** Para onde a palma aponta. */
  readonly palm: Vec3;
  /** Para onde os dedos apontam. Ausente = para longe do corpo (o natural). */
  readonly fingers?: Vec3;
  /** Forma dos dedos. Ausente = mão aberta. */
  readonly gesture?: HandGesture;
}

export interface RigPose {
  /** Mão esquerda do boneco (lado +X). */
  readonly left: HandTarget;
  /** Mão direita do boneco (lado -X). */
  readonly right: HandTarget;
  /** Giro da cabeça: para os lados (positivo = para a esquerda dele), para baixo e de lado. */
  readonly headYaw: number;
  readonly headPitch: number;
  readonly headRoll: number;
  /** Giro do corpo para os lados (positivo = para a esquerda dele), para virar para onde mira. */
  readonly bodyYaw: number;
  /** 1 = cartas no leque, na mão; 0 = cartas empilhadas na mesa. */
  readonly cardsInHand: number;
  /**
   * Tremida do boneco inteiro (0 = parado, 1 = forte), como no soco na mesa. Vale na hora,
   * sem a perseguição suave: suavizada, uma vibração rápida simplesmente sumiria.
   */
  readonly shake: number;
}

/** Inclinação da cabeça para olhar o meio da mesa (positivo = para baixo). */
const TABLE_PITCH = 0.3;
/** Inclinação para olhar o leque na própria mão. */
const CARDS_PITCH = 0.35;
const BREATH_SPEED = 1.6;
const BREATH = 0.008;
/** Distância entre as mãos que seguram o leque. */
const HOLD_GRIP = 0.085;
/** Fora dos emotes, o corpo acompanha só um pouco o olhar; a cabeça faz o resto. */
const BODY_FOLLOW = 0.35;
/** Mãos paradas ficam com os dedos levemente dobrados, como mãos de verdade. */
const RELAXED = { gesture: 'relaxed' } as const;
/** Dedos fechados em volta do leque de cartas. */
const GRIP = { gesture: 'grip' } as const;

/** Os alvos do boneco neste instante. */
export function rigTargets(input: RigInput): RigPose {
  const breath = Math.sin(input.time * BREATH_SPEED + input.seed) * BREATH;
  // O emote vem antes de tudo: foi o próprio jogador que pediu. As cartas vão para a mesa (RE-07).
  if (input.emote) return withHandEmote(restingPose(breath, input), input.emote, input.time);
  if (input.isCelebrating) return celebratePose(input.time);

  const isHolding = input.place === 'table' && input.hasCards && input.live?.hands === 'holding';
  if (isHolding) return holdingPose(breath, input.live?.lookX ?? 0);

  const base = restingPose(breath, input);
  const action = input.isFidgeting
    ? idleActionAt(input.time, input.seed, IDLE_ACTIONS[input.place])
    : null;
  return action ? withIdleAction(base, action, input.time) : base;
}

/** Parado, sem segurar as cartas: em pé ou com as mãos na mesa. */
function restingPose(breath: number, input: RigInput): RigPose {
  return input.place === 'table' ? tablePose(breath, input.live) : standingPose(breath);
}

function standingPose(breath: number): RigPose {
  return {
    left: hand([0.39, 0.45 + breath, 0.06], [-1, 0, 0.2], RELAXED),
    right: hand([-0.39, 0.45 + breath, 0.06], [1, 0, 0.2], RELAXED),
    headYaw: 0,
    headPitch: 0.05,
    headRoll: 0,
    bodyYaw: 0,
    cardsInHand: 0,
    shake: 0,
  };
}

/** À mesa, com as cartas na mesa: mãos apoiadas e a cabeça segue o mouse do jogador. */
function tablePose(breath: number, live: AvatarLive | null): RigPose {
  const handY = TABLE_HEIGHT + 0.04;
  const lookYaw = -(live?.lookX ?? 0) * MOUSE_LOOK_LIMIT.yaw;
  return {
    left: hand([0.2, handY, 0.47 + breath], DOWN, RELAXED),
    right: hand([-0.2, handY, 0.47 + breath], DOWN, RELAXED),
    headYaw: lookYaw,
    headPitch: TABLE_PITCH - (live?.lookY ?? 0) * MOUSE_LOOK_LIMIT.pitch,
    headRoll: 0,
    bodyYaw: lookYaw * BODY_FOLLOW,
    cardsInHand: 0,
    shake: 0,
  };
}

/** Segurando o leque na frente do peito e olhando para ele. */
function holdingPose(breath: number, lookX: number): RigPose {
  const [x, y, z] = HELD_CARDS_POINT;
  return {
    left: hand([x + HOLD_GRIP, y + breath, z - 0.02], [-1, 0.2, 0.3], GRIP),
    right: hand([x - HOLD_GRIP, y + breath, z - 0.02], [1, 0.2, 0.3], GRIP),
    headYaw: -lookX * 0.15,
    headPitch: CARDS_PITCH,
    headRoll: 0,
    bodyYaw: 0,
    cardsInHand: 1,
    shake: 0,
  };
}

function celebratePose(time: number): RigPose {
  const wave = (side: number) => Math.sin(time * 12 + side) * 0.05;
  return {
    left: hand([0.36 + wave(1), 1.18, 0.08], FORWARD),
    right: hand([-0.36 + wave(-1), 1.18, 0.08], FORWARD),
    headYaw: 0,
    headPitch: -0.2,
    headRoll: Math.sin(time * 6) * 0.12,
    bodyYaw: 0,
    cardsInHand: 0,
    shake: 0,
  };
}

/** Mistura a pose de base com a ação à toa, conforme o peso dela no momento. */
function withIdleAction(base: RigPose, action: IdleAction, time: number): RigPose {
  return blendPoses(base, idleTarget(base, action, time), actionWeight(action.progress));
}

/** A pose "cheia" de cada ação (com peso 1). */
function idleTarget(base: RigPose, action: IdleAction, time: number): RigPose {
  switch (action.id) {
    case 'wave':
      return {
        ...base,
        right: hand([-0.36 + Math.sin(time * 10) * 0.05, 1.1, 0.18], FORWARD),
        headRoll: 0.1,
      };
    case 'scratch':
      return {
        ...base,
        right: hand([-0.27, 1.2 + Math.sin(time * 16) * 0.02, 0.02], [1, 0, 0]),
        headRoll: -0.15,
        headPitch: base.headPitch - 0.05,
      };
    case 'stretch':
      return {
        ...base,
        left: hand([0.3, 1.18, -0.04], FORWARD),
        right: hand([-0.3, 1.18, -0.04], FORWARD),
        headPitch: -0.3,
      };
    case 'hips':
      return {
        ...base,
        left: hand([0.37, 0.55, -0.04], [-1, 0, 0]),
        right: hand([-0.37, 0.55, -0.04], [1, 0, 0]),
        headRoll: 0.08,
      };
    case 'chin':
      return {
        ...base,
        right: hand([-0.04, 0.83, 0.33], [0, 1, 0.3]),
        headYaw: base.headYaw + 0.15,
        headPitch: base.headPitch + 0.05,
        headRoll: 0.1,
      };
    case 'drum':
      return {
        ...base,
        right: hand(
          [-0.24, TABLE_HEIGHT + 0.04 + Math.abs(Math.sin(time * 14)) * 0.025, 0.5],
          DOWN,
        ),
        headPitch: base.headPitch + 0.15,
      };
    case 'lookAround':
      return {
        ...base,
        headYaw: base.headYaw + Math.sin(action.progress * Math.PI * 2) * 0.6,
      };
  }
}
