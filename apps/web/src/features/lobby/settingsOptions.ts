/**
 * Opções oferecidas nos controles de configuração do lobby.
 * Todas ficam dentro de `SETTINGS_LIMITS` do motor (conferido no teste).
 */

export const POINTS_OPTIONS = [3, 4, 5, 6, 7, 8, 10, 12, 15, 20] as const;

/** Tempos-limite em segundos; `null` = sem limite. */
export const TIME_LIMIT_OPTIONS = [null, 30, 45, 60, 90, 120, 180] as const;

/** Valor usado no `<select>` para "sem limite" (o HTML só guarda texto). */
const NO_LIMIT = 'off';

export function timeLimitToValue(limitSec: number | null): string {
  return limitSec === null ? NO_LIMIT : String(limitSec);
}

/** Converte o valor do `<select>` de volta; texto inesperado vira "sem limite". */
export function timeLimitFromValue(value: string): number | null {
  const seconds = Number(value);
  return value === NO_LIMIT || !Number.isInteger(seconds) ? null : seconds;
}

export function timeLimitLabel(limitSec: number | null): string {
  return limitSec === null ? 'Sem limite' : `${limitSec} segundos`;
}

/** Texto de cada intervalo do "Trocar cartas" (`1` = toda rodada). */
export function handSwapIntervalLabel(everyRounds: number): string {
  return everyRounds === 1 ? 'A cada rodada' : `A cada ${everyRounds} rodadas`;
}
