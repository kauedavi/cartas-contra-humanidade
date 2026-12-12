export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 10;
export const HAND_SIZE = 10;

/** Como o papel de Czar passa de um jogador para o próximo. */
export type CzarRotation = 'clockwise' | 'counterclockwise' | 'roundWinner' | 'random';

/** Configurações da partida, definidas pelo anfitrião no lobby. */
export interface GameSettings {
  /** Pontos necessários para vencer. */
  readonly pointsToWin: number;
  /** Tempo para jogar cartas, em segundos (`null` = sem limite). */
  readonly playTimeLimitSec: number | null;
  /** Tempo para o Czar escolher, em segundos (`null` = sem limite). */
  readonly judgeTimeLimitSec: number | null;
  readonly czarRotation: CzarRotation;
  readonly houseRules: HouseRules;
}

/** Regras da casa opcionais (implementadas na etapa 8). */
export interface HouseRules {
  readonly rebootTheUniverse: boolean;
  readonly godIsDead: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  pointsToWin: 7,
  playTimeLimitSec: 60,
  judgeTimeLimitSec: 60,
  czarRotation: 'clockwise',
  houseRules: {
    rebootTheUniverse: false,
    godIsDead: false,
  },
};
