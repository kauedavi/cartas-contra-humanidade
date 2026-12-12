/**
 * Coisas que o boneco faz sozinho quando está à toa: coçar a cabeça, se espreguiçar, tamborilar
 * na mesa... Quem escolhe é uma conta determinística a partir do tempo e de uma semente: não
 * precisa guardar estado, e cada boneco (semente diferente) faz coisas diferentes na mesma hora.
 */

/** Onde o boneco está: em pé (lobby, editor) ou à mesa da partida. */
export type AvatarPlace = 'standing' | 'table';

export type IdleActionId = 'wave' | 'scratch' | 'stretch' | 'hips' | 'chin' | 'drum' | 'lookAround';

export interface IdleAction {
  readonly id: IdleActionId;
  /** 0 no começo da ação, 1 no fim. */
  readonly progress: number;
}

/** Ações possíveis em cada lugar (tamborilar só faz sentido com uma mesa na frente). */
export const IDLE_ACTIONS: Readonly<Record<AvatarPlace, readonly IdleActionId[]>> = {
  standing: ['wave', 'scratch', 'stretch', 'hips', 'chin', 'lookAround'],
  table: ['drum', 'chin', 'scratch', 'stretch', 'lookAround', 'wave'],
};

const DURATION_S: Readonly<Record<IdleActionId, number>> = {
  wave: 2.4,
  scratch: 2.6,
  stretch: 3.2,
  hips: 3.6,
  chin: 4,
  drum: 3,
  lookAround: 3.4,
};

/** O tempo é dividido em janelas; em cada uma o boneco faz no máximo uma ação. */
const SLOT_S = 6;
/** Chance de uma janela ficar sem ação nenhuma (o boneco só respira). */
const REST_CHANCE = 0.35;

/** A ação em andamento no instante `time` (segundos), ou `null` se o boneco está só parado. */
export function idleActionAt(
  time: number,
  seed: number,
  actions: readonly IdleActionId[],
): IdleAction | null {
  if (actions.length === 0 || time < 0) return null;
  const slot = Math.floor(time / SLOT_S);
  if (noise(seed, slot, 0) < REST_CHANCE) return null;

  const id = actions[Math.floor(noise(seed, slot, 1) * actions.length)];
  if (id === undefined) return null;
  const duration = DURATION_S[id];
  const start = noise(seed, slot, 2) * (SLOT_S - duration);
  const elapsed = time - slot * SLOT_S - start;
  if (elapsed < 0 || elapsed >= duration) return null;
  return { id, progress: elapsed / duration };
}

/**
 * Quanto a ação está "valendo" (0 a 1): entra e sai suavemente, para a pose
 * não pular de uma vez para a ação e de volta.
 */
export function actionWeight(progress: number): number {
  const edge = 0.22;
  const ramp = Math.min(1, progress / edge, (1 - progress) / edge);
  const clamped = Math.max(0, ramp);
  return clamped * clamped * (3 - 2 * clamped);
}

/** Número pseudoaleatório em [0, 1) a partir de três inteiros (hash simples e rápido). */
function noise(seed: number, slot: number, channel: number): number {
  let hash = Math.imul(seed | 0, 0x9e3779b1) ^ Math.imul(slot | 0, 0x85ebca77);
  hash ^= Math.imul(channel + 1, 0xc2b2ae3d);
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b);
  hash ^= hash >>> 16;
  return (hash >>> 0) / 4294967296;
}
