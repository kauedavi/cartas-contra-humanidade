/**
 * Ciclo de cores da "luz RGB" do setup gamer: o matiz dá a volta no arco-íris devagar.
 * `offset` (0–1) desloca o ciclo, para cada fita de LED estar numa cor diferente.
 */

/** Segundos para dar uma volta completa no arco-íris. */
export const RGB_CYCLE_SECONDS = 12;

/** Matiz (0–1) da luz RGB no instante `seconds`. */
export function rgbHueAt(seconds: number, offset = 0): number {
  const turn = seconds / RGB_CYCLE_SECONDS + offset;
  return turn - Math.floor(turn);
}
