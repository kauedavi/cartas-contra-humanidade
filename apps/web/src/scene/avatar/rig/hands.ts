import type { Vec3 } from '../../seating';
import { HAND_ANCHOR } from '../dimensions';
import { normalize, sub } from './vec3';

/** Lado do boneco: 1 = esquerda dele (+X), -1 = direita (-X). */
export type Side = 1 | -1;

/**
 * Forma dos dedos. `thumb` = punho com o polegar esticado (joinha); `point` = só o indicador
 * esticado; `middle` = só o dedo do meio; `pinch` = pontas dos dedos juntas (🤌).
 */
export type HandGesture = 'open' | 'fist' | 'thumb' | 'point' | 'middle' | 'pinch';

/** Ponto dentro do corpo de onde a mão "sai" (as mãos flutuam, sem braços). */
export function handAnchor(side: Side): Vec3 {
  return [side * HAND_ANCHOR.x, HAND_ANCHOR.y, HAND_ANCHOR.z];
}

/** Direção natural dos dedos: para longe da âncora no corpo. */
export function naturalFingers(wrist: Vec3, side: Side): Vec3 {
  return normalize(sub(wrist, handAnchor(side)));
}

/** Quanto cada dedo está dobrado (0 = esticado, 1 = fechado). */
export interface FingerCurls {
  readonly index: number;
  readonly middle: number;
  readonly ring: number;
  readonly thumb: number;
}

const CURLS: Readonly<Record<HandGesture, FingerCurls>> = {
  open: { index: 0, middle: 0, ring: 0, thumb: 0 },
  fist: { index: 1, middle: 1, ring: 1, thumb: 1 },
  thumb: { index: 1, middle: 1, ring: 1, thumb: -1 },
  point: { index: 0, middle: 1, ring: 1, thumb: 1 },
  middle: { index: 1, middle: 0, ring: 1, thumb: 1 },
  pinch: { index: 0.55, middle: 0.6, ring: 0.65, thumb: 0.7 },
};

/**
 * Dobra de cada dedo num gesto. O polegar aceita -1: esticado para fora, bem afastado
 * dos outros dedos (joinha).
 */
export function fingerCurls(gesture: HandGesture): FingerCurls {
  return CURLS[gesture];
}
