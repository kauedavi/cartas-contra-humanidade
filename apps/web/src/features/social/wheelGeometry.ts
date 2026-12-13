/**
 * Geometria da roda de emotes (RE-01): as opções ficam em círculo, a primeira no alto e as
 * outras em sentido horário. Com o mouse, vale a direção a partir do centro da roda.
 */

/** Ângulo (graus, horário a partir do alto) da opção `index` numa roda com `count` opções. */
export function slotAngle(index: number, count: number): number {
  return count > 0 ? (index * 360) / count : 0;
}

/**
 * Opção apontada pelo mouse, a `dx`/`dy` pixels do centro (y para baixo, como na tela).
 * Perto demais do centro (`deadZone`) não aponta para nenhuma: dá para desistir.
 */
export function slotAt(dx: number, dy: number, count: number, deadZone: number): number | null {
  if (count <= 0 || Math.hypot(dx, dy) < deadZone) return null;
  const angle = Math.atan2(dx, -dy); // 0 no alto, positivo no sentido horário
  const turn = (angle + 2 * Math.PI) % (2 * Math.PI);
  const step = (2 * Math.PI) / count;
  return Math.floor((turn + step / 2) / step) % count;
}
