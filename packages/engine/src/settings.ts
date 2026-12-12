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

export const CZAR_ROTATIONS: readonly CzarRotation[] = [
  'clockwise',
  'counterclockwise',
  'roundWinner',
  'random',
];

/** Limites aceitos para cada configuração (a interface usa os mesmos valores nos controles). */
export const SETTINGS_LIMITS = {
  pointsToWin: { min: 1, max: 30 },
  timeLimitSec: { min: 15, max: 300 },
} as const;

const isIntegerBetween = (value: number, range: { min: number; max: number }) =>
  Number.isInteger(value) && value >= range.min && value <= range.max;

const isValidTimeLimit = (value: number | null) =>
  value === null || isIntegerBetween(value, SETTINGS_LIMITS.timeLimitSec);

export function isValidSettings(settings: GameSettings): boolean {
  return (
    isIntegerBetween(settings.pointsToWin, SETTINGS_LIMITS.pointsToWin) &&
    isValidTimeLimit(settings.playTimeLimitSec) &&
    isValidTimeLimit(settings.judgeTimeLimitSec) &&
    CZAR_ROTATIONS.includes(settings.czarRotation)
  );
}

/** Converte um limite em segundos no horário-limite absoluto (ou `null` = sem limite). */
export function deadlineFrom(now: number, limitSec: number | null): number | null {
  return limitSec === null ? null : now + limitSec * 1000;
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
