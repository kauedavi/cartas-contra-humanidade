/** Deslocamento do boneco inteiro numa tremida (espaço do boneco). */
export interface ShakeOffset {
  readonly x: number;
  readonly y: number;
  /** Giro de lado, em radianos. */
  readonly roll: number;
}

/** Na tremida mais forte: quanto o boneco se desloca (unidades da cena) e gira. */
const SHAKE_DISTANCE = 0.014;
const SHAKE_ROLL = 0.045;
/**
 * Frequências diferentes em cada eixo (rad/s), para a tremida parecer irregular em vez de um
 * vaivém repetido.
 */
const FREQUENCY = { x: 71, y: 53, roll: 61 } as const;

export const NO_SHAKE: ShakeOffset = { x: 0, y: 0, roll: 0 };

/** Onde o boneco está na tremida neste instante (`intensity` de 0 a 1). */
export function shakeOffset(intensity: number, time: number): ShakeOffset {
  if (intensity <= 0) return NO_SHAKE;
  return {
    x: Math.sin(time * FREQUENCY.x) * SHAKE_DISTANCE * intensity,
    y: Math.sin(time * FREQUENCY.y + 1) * SHAKE_DISTANCE * 0.5 * intensity,
    roll: Math.sin(time * FREQUENCY.roll + 2) * SHAKE_ROLL * intensity,
  };
}
