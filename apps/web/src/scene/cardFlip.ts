/**
 * Virada de uma carta deitada na mesa, em três tempos: sobe, gira no ar e desce.
 * Girando colada na mesa, metade da carta atravessaria o tampo.
 */

/** Duração da virada completa, em segundos. */
export const FLIP_DURATION_S = 0.9;
/** Altura máxima da virada, em larguras de carta (precisa passar de meia largura). */
export const FLIP_HEIGHT = 0.75;

/** Fim da subida e fim do giro, em proporção da virada (o resto é a descida). */
const RISE_END = 0.3;
const TURN_END = 0.7;

export interface FlipPose {
  /** Quanto da altura máxima a carta está (0 = na mesa, 1 = no alto). */
  readonly lift: number;
  /** Quanto do giro já aconteceu (0 = face antiga, 1 = face nova). */
  readonly turn: number;
}

/** Pose da carta num ponto da virada (`progress` de 0 a 1). */
export function flipPose(progress: number): FlipPose {
  const t = clamp01(progress);
  const lift =
    t < RISE_END
      ? smooth(t / RISE_END)
      : t < TURN_END
        ? 1
        : 1 - smooth((t - TURN_END) / (1 - TURN_END));
  const turn = smooth(clamp01((t - RISE_END) / (TURN_END - RISE_END)));
  return { lift, turn };
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Começa e termina devagar (smoothstep). */
function smooth(value: number): number {
  return value * value * (3 - 2 * value);
}
