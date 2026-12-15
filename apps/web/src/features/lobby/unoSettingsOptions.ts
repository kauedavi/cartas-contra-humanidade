import { UNO_SETTINGS_LIMITS, type UnoScoring } from '@cah/engine-uno';

/**
 * Opções oferecidas nos controles de regras do SUN.
 * Todas ficam dentro de `UNO_SETTINGS_LIMITS` do motor (conferido no teste).
 */

const { targetScore } = UNO_SETTINGS_LIMITS;

/** Metas de pontos: de 100 a 1000, de 50 em 50 (seção 2.3). */
export const UNO_TARGET_OPTIONS: readonly number[] = Array.from(
  { length: (targetScore.max - targetScore.min) / targetScore.step + 1 },
  (_, i) => targetScore.min + i * targetScore.step,
);

/** Tempos por vez, em segundos; `null` = sem limite. */
export const UNO_TURN_OPTIONS = [null, 10, 15, 20, 30, 45, 60, 90, 120] as const;

export const UNO_SCORING_TEXT: Record<UnoScoring, { label: string; hint: string }> = {
  points: {
    label: 'Pontos',
    hint: 'Quem zera a mão soma as cartas que sobraram com os outros. Vence quem chegar à meta.',
  },
  singleHand: {
    label: 'Mão única',
    hint: 'Quem zera a mão primeiro vence a partida.',
  },
};
