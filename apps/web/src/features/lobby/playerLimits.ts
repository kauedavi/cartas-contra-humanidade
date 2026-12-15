import { MAX_PLAYERS, MIN_PLAYERS } from '@cah/engine';
import { UNO_MAX_PLAYERS, UNO_MIN_PLAYERS } from '@cah/engine-uno';
import type { GameKind } from '@cah/protocol';

/** Quantos jogadores cada jogo aceita (o lobby mostra as vagas e libera o "Começar"). */
export interface PlayerLimits {
  readonly min: number;
  readonly max: number;
}

export const PLAYER_LIMITS: Readonly<Record<GameKind, PlayerLimits>> = {
  cah: { min: MIN_PLAYERS, max: MAX_PLAYERS },
  uno: { min: UNO_MIN_PLAYERS, max: UNO_MAX_PLAYERS },
};
