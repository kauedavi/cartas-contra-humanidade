/**
 * Tremor de terremoto: cada eixo é uma soma de senos com frequências que quase nunca se
 * alinham, então o movimento parece irregular sem sortear nada a cada quadro.
 */

export type ShakeAxis = 'x' | 'y' | 'z' | 'pitch' | 'roll';

/** Frequências (rad/s) de cada eixo: entre 4 e 13 tremidas por segundo. */
const FREQUENCIES: Readonly<Record<ShakeAxis, readonly [number, number, number]>> = {
  x: [31, 47.3, 71.7],
  y: [27.1, 53.9, 66.2],
  z: [35.3, 44.1, 79.4],
  pitch: [23.7, 41.9, 61.3],
  roll: [29.9, 38.3, 83.1],
};
/** O chão sobe e desce menos do que balança para os lados. */
const AXIS_SCALE: Readonly<Record<ShakeAxis, number>> = {
  x: 1,
  y: 0.5,
  z: 1,
  pitch: 0.3,
  roll: 0.3,
};
/** O tremor vem em ondas: fica mais forte e mais fraco devagar. */
const SURGE_SPEED = 2.1;

/**
 * Deslocamento de um eixo no instante `time` (segundos), nunca maior que `amplitude`
 * (metros nos eixos x, y e z; radianos por metro nos giros).
 */
export function shakeAt(time: number, amplitude: number, axis: ShakeAxis): number {
  if (amplitude <= 0) return 0;
  const [a, b, c] = FREQUENCIES[axis];
  // Pesos 1 + 0,6 + 0,4 = 2: dividido por 2, a soma fica entre -1 e 1.
  const wave =
    (Math.sin(time * a) + Math.sin(time * b + 1.3) * 0.6 + Math.sin(time * c + 2.1) * 0.4) / 2;
  const surge = 0.65 + 0.35 * Math.sin(time * SURGE_SPEED);
  return wave * surge * amplitude * AXIS_SCALE[axis];
}
