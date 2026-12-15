/**
 * Geometria da mesa redonda (RV-04): onde fica cada lugar e de que tamanho é a mesa.
 *
 * Convenção usada em toda a cena: o centro da mesa é a origem, o eixo Y aponta para cima
 * e um lugar no ângulo θ fica em (sen θ · r, y, cos θ · r). O ângulo 0 é o lugar "da frente"
 * (eixo +Z), onde a cena coloca o jogador local.
 */

/** Ponto 3D [x, y, z]. */
export type Vec3 = readonly [number, number, number];

/** Altura do tampo da mesa, em metros. */
export const TABLE_HEIGHT = 0.75;

/** Distância da borda da mesa até o centro do boneco sentado. */
export const SEAT_GAP = 0.4;

/** Altura dos olhos do jogador (onde fica a câmera em primeira pessoa). */
export const EYE_HEIGHT = 1.5;

/** Com 2 jogadores, frente a frente numa mesa menor (RUV-9). */
const TWO_SEAT_RADIUS = 1.0;
const MIN_TABLE_RADIUS = 1.2;
const MAX_TABLE_RADIUS = 1.9;
const MIN_SEATS = 3;
const MAX_SEATS = 10;

/** Raio do tampo: a mesa cresce com o número de lugares para ninguém ficar apertado. */
export function tableRadiusFor(seatCount: number): number {
  if (seatCount === 2) return TWO_SEAT_RADIUS;
  const clamped = Math.min(Math.max(seatCount, MIN_SEATS), MAX_SEATS);
  const progress = (clamped - MIN_SEATS) / (MAX_SEATS - MIN_SEATS);
  return MIN_TABLE_RADIUS + progress * (MAX_TABLE_RADIUS - MIN_TABLE_RADIUS);
}

/**
 * Ângulo do lugar `index` com os lugares distribuídos igualmente.
 * `frontIndex` é o lugar que deve ficar no ângulo 0 (o jogador local).
 */
export function seatAngle(index: number, seatCount: number, frontIndex = 0): number {
  if (seatCount <= 0) return 0;
  return (2 * Math.PI * (index - frontIndex)) / seatCount;
}

/** Ponto num círculo centrado na mesa. */
export function pointOnCircle(angle: number, radius: number, y: number): Vec3 {
  return [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
}

/**
 * Rotação em Y para um objeto no ângulo `angle` olhar para o centro da mesa
 * (considerando que a "frente" do objeto aponta para +Z).
 */
export function facingCenter(angle: number): number {
  return angle + Math.PI;
}
