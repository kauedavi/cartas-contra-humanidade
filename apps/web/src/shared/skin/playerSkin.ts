import { DEFAULT_SKIN, type Skin } from '@cah/customization';
import type { PlayerId } from '@cah/engine';

/** Cores dos lugares, usadas no boneco de quem ainda não enviou a própria skin. */
export const SEAT_COLORS = [
  '#ff006e',
  '#3a86ff',
  '#ffbe0b',
  '#2ec27e',
  '#8338ec',
  '#fb5607',
  '#06d6a0',
  '#e9c46a',
  '#00b4d8',
  '#f15bb5',
] as const;

/**
 * Skin do jogador: a que ele enviou ou, enquanto ela não chega, a padrão na cor do lugar
 * (`seatIndex` = posição dele na lista de jogadores). Assim ninguém aparece igual.
 */
export function playerSkin(
  skins: Readonly<Record<PlayerId, Skin>>,
  playerId: PlayerId,
  seatIndex: number,
): Skin {
  const sent = skins[playerId];
  if (sent) return sent;
  const bodyColor = SEAT_COLORS[seatIndex % SEAT_COLORS.length] ?? SEAT_COLORS[0];
  return { ...DEFAULT_SKIN, bodyColor };
}
