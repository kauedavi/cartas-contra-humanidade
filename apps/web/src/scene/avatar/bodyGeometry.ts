import {
  CapsuleGeometry,
  LatheGeometry,
  PlaneGeometry,
  SphereGeometry,
  SplineCurve,
  Vector2,
} from 'three';
import { FACE_SPAN, HEAD_RADIUS, HEAD_SCALE, HEAD_Y } from './dimensions';

/**
 * Geometrias do boneco, criadas uma vez e compartilhadas por todos (nunca a cada quadro).
 * O corpo é um "feijão": barriga larga embaixo, afinando até se fundir na cabeça redonda.
 */

/**
 * Contorno do corpo ([raio, altura]) da sola até a "cintura", suavizado por uma curva.
 * O último ponto já está na superfície da cabeça, chegando nela pela tangente.
 */
const LOWER_OUTLINE: readonly (readonly [number, number])[] = [
  [0, 0.13],
  [0.18, 0.15],
  [0.29, 0.25],
  [0.32, 0.38],
  [0.3, 0.5],
  [0.255, 0.62],
  [0.212, 0.72],
  [0.198, 0.78],
  [0.208, 0.83],
  [headRadiusAt(HEAD_Y - 0.19), HEAD_Y - 0.19],
];
/** Alturas (abaixo do centro da cabeça) onde o corpo continua colado por dentro da cabeça. */
const HEAD_BLEND_DROPS = [0.16, 0.12, 0.08, 0.04] as const;

/** Raio da cabeça (um tiquinho menor, para o corpo ficar por dentro dela) na altura `y`. */
function headRadiusAt(y: number): number {
  const radius = HEAD_RADIUS * HEAD_SCALE * 0.995;
  return Math.sqrt(Math.max(0, radius * radius - (y - HEAD_Y) ** 2));
}

function bodyOutline(): Vector2[] {
  const lower = new SplineCurve(LOWER_OUTLINE.map(([radius, y]) => new Vector2(radius, y)));
  const blend = HEAD_BLEND_DROPS.map(
    (drop) => new Vector2(headRadiusAt(HEAD_Y - drop), HEAD_Y - drop),
  );
  const lastDrop = HEAD_BLEND_DROPS[HEAD_BLEND_DROPS.length - 1] ?? 0;
  return [...lower.getPoints(48), ...blend, new Vector2(0, HEAD_Y - lastDrop)];
}

export const BODY_GEOMETRY = new LatheGeometry(bodyOutline(), 48);

export const LEG_GEOMETRY = new CapsuleGeometry(0.055, 0.1, 6, 14);
export const FOOT_GEOMETRY = new SphereGeometry(0.075, 18, 12);

export const PALM_GEOMETRY = new SphereGeometry(0.055, 18, 12);
/**
 * Cada dedo tem duas falanges: a de baixo (base) e a da ponta. As pontas arredondadas das
 * cápsulas se encontram na articulação, então o dedo dobra sem abrir um buraco no meio.
 */
export const FINGER_SEGMENTS = {
  base: { radius: 0.017, length: 0.028 },
  tip: { radius: 0.016, length: 0.022 },
} as const;
export const FINGER_BASE_GEOMETRY = new CapsuleGeometry(
  FINGER_SEGMENTS.base.radius,
  FINGER_SEGMENTS.base.length,
  4,
  10,
);
export const FINGER_TIP_GEOMETRY = new CapsuleGeometry(
  FINGER_SEGMENTS.tip.radius,
  FINGER_SEGMENTS.tip.length,
  4,
  10,
);
export const THUMB_GEOMETRY = new CapsuleGeometry(0.016, 0.03, 4, 10);

export const HEAD_GEOMETRY = new SphereGeometry(HEAD_RADIUS, 40, 28);
/** Calota da frente da cabeça onde a textura do rosto é aplicada. */
export const FACE_GEOMETRY = new SphereGeometry(
  HEAD_RADIUS * 1.004,
  32,
  24,
  Math.PI / 2 - FACE_SPAN / 2,
  FACE_SPAN,
  Math.PI / 2 - FACE_SPAN / 2,
  FACE_SPAN,
);

/** Tamanho das cartinhas na mão do boneco. */
export const HELD_CARD_SIZE = { width: 0.11, height: 0.154 } as const;
/** Carta com o "pivô" na borda de baixo, onde a mão segura (o leque abre a partir dali). */
export const HELD_CARD_GEOMETRY = new PlaneGeometry(
  HELD_CARD_SIZE.width,
  HELD_CARD_SIZE.height,
).translate(0, HELD_CARD_SIZE.height / 2, 0);
