export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 10;
export const HAND_SIZE = 10;

/** Formas de passar o papel de Czar de um jogador para o próximo. */
export const CZAR_ROTATIONS = ['clockwise', 'counterclockwise', 'roundWinner', 'random'] as const;
export type CzarRotation = (typeof CZAR_ROTATIONS)[number];

/** Configurações da partida, definidas pelo anfitrião no lobby. */
export interface GameSettings {
  /** Pontos necessários para vencer. */
  readonly pointsToWin: number;
  /** Tempo para jogar cartas, em segundos (`null` = sem limite). */
  readonly playTimeLimitSec: number | null;
  /** Tempo para o Czar escolher, em segundos (`null` = sem limite). */
  readonly judgeTimeLimitSec: number | null;
  readonly czarRotation: CzarRotation;
  /** Quem escolhe a resposta vencedora (só um estilo vale por vez). */
  readonly ruleStyle: RuleStyle;
  readonly houseRules: HouseRules;
  /**
   * Pacotes de cartas desativados pelo anfitrião. Guardar os desativados (e não os ativos)
   * faz todo pacote, inclusive um novo, entrar por padrão.
   */
  readonly excludedDeckIds: readonly string[];
}

/**
 * Estilos de regras (mudam quem julga as respostas):
 * - `standard`: o Czar da rodada escolhe a vencedora (regra oficial);
 * - `godIsDead`: "Deus Está Morto" (RC-03): não há Czar, todos jogam e votam.
 */
export const RULE_STYLES = ['standard', 'godIsDead'] as const;
export type RuleStyle = (typeof RULE_STYLES)[number];

/** Regras extras, que podem ser combinadas com qualquer estilo. */
export interface HouseRules {
  /** "Reiniciar o Universo" (RC-02): gastar 1 ponto para trocar cartas da mão. */
  readonly rebootTheUniverse: boolean;
  /** "Trocar cartas": trocar até HAND_SWAP_MAX_CARDS cartas, com intervalo entre as trocas. */
  readonly handSwap: HandSwapRule;
}

/** De quantas em quantas rodadas cada jogador pode trocar cartas (o anfitrião escolhe). */
export const HAND_SWAP_INTERVALS = [1, 2, 3] as const;
export type HandSwapInterval = (typeof HAND_SWAP_INTERVALS)[number];

/** Quantas cartas, no máximo, um jogador pode trocar de uma vez. */
export const HAND_SWAP_MAX_CARDS = 3;

/** Configuração do "Trocar cartas". O intervalo fica guardado mesmo com a regra desligada. */
export interface HandSwapRule {
  readonly enabled: boolean;
  /** Rodadas de espera entre duas trocas do mesmo jogador (1 = uma troca por rodada). */
  readonly everyRounds: HandSwapInterval;
}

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
    CZAR_ROTATIONS.includes(settings.czarRotation) &&
    RULE_STYLES.includes(settings.ruleStyle) &&
    HAND_SWAP_INTERVALS.includes(settings.houseRules.handSwap.everyRounds)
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
  ruleStyle: 'standard',
  houseRules: {
    rebootTheUniverse: false,
    handSwap: { enabled: false, everyRounds: 1 },
  },
  excludedDeckIds: [],
};
