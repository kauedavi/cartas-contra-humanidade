import { NO_PACKS, type UnoPacks } from './packs';

export const UNO_MIN_PLAYERS = 2;
export const UNO_MAX_PLAYERS = 10;
export const UNO_HAND_SIZE = 7;
/** Cartas que compra quem é pego sem avisar "SUN!" (RU-08). */
export const LAST_CARD_PENALTY = 2;
/** Cartas extras que compra quem desafia um +4 legal (RUC-5): o total do +4 mais 2. */
export const CHALLENGE_FAIL_PENALTY = 2;
/** Folga para quem cai durante a própria vez voltar antes de a vez ser pulada (RU-22). */
export const DISCONNECTED_TURN_GRACE_MS = 10_000;

/**
 * Formas de contar a partida (RU-12):
 * - `singleHand`: quem zera a mão vence a partida;
 * - `points`: quem zera soma as cartas dos outros; vence quem chegar à meta.
 */
export const UNO_SCORING_MODES = ['singleHand', 'points'] as const;
export type UnoScoring = (typeof UNO_SCORING_MODES)[number];

/** Regras da casa (seção 2.4). */
export interface UnoHouseRules {
  /** RUC-1: responder +2/+4 com +2/+4 e passar o acúmulo adiante. */
  readonly stacking: boolean;
  /** RUC-2: em vez de comprar 1, comprar até sair uma carta que dá para jogar. */
  readonly drawUntilPlayable: boolean;
  /** RUC-3: quem tem uma carta idêntica à do topo pode jogá-la fora da vez ("corte"). */
  readonly jumpIn: boolean;
  /** RUC-4: o 7 troca de mão com um jogador escolhido; o 0 passa todas as mãos adiante. */
  readonly sevenZero: boolean;
  /** RUC-5: o +4 só é legal sem carta da cor atual, e o alvo pode desafiar. */
  readonly wildDrawFourChallenge: boolean;
  /**
   * RUC-6: na mesma jogada, dá para descartar junto as cartas que combinam com a anterior
   * (mesma cor, mesmo número ou mesmo símbolo), como num "espelho".
   */
  readonly mirror: boolean;
  /** RUC-7: +2 e +4 de qualquer cor se combinam: vários na mesma jogada e +2 sobre +4. */
  readonly drawSequence: boolean;
}

/** Nomes das regras da casa, na ordem em que aparecem na tela. */
export const UNO_HOUSE_RULES = [
  'stacking',
  'drawUntilPlayable',
  'jumpIn',
  'sevenZero',
  'wildDrawFourChallenge',
  'mirror',
  'drawSequence',
] as const satisfies readonly (keyof UnoHouseRules)[];

/** Configurações da partida, definidas pelo anfitrião no lobby (seção 2.3). */
export interface UnoSettings {
  readonly scoring: UnoScoring;
  /** Meta de pontos (só no modo `points`). */
  readonly targetScore: number;
  /** Tempo por vez, em segundos (`null` = sem limite). */
  readonly turnSeconds: number | null;
  readonly houseRules: UnoHouseRules;
  /** Pacotes de cartas somados ao baralho base (seção 2.7). */
  readonly packs: UnoPacks;
}

/** Limites aceitos para cada configuração (a interface usa os mesmos valores nos controles). */
export const UNO_SETTINGS_LIMITS = {
  targetScore: { min: 100, max: 1000, step: 50 },
  turnSeconds: { min: 10, max: 120 },
} as const;

export const DEFAULT_UNO_SETTINGS: UnoSettings = {
  scoring: 'points',
  targetScore: 500,
  turnSeconds: 30,
  // Acumular e Comprar até poder são o jeito de jogar do grupo (decisão U0); as outras vêm desligadas.
  houseRules: {
    stacking: true,
    drawUntilPlayable: true,
    jumpIn: false,
    sevenZero: false,
    wildDrawFourChallenge: false,
    mirror: false,
    drawSequence: false,
  },
  packs: NO_PACKS,
};

const isIntegerBetween = (value: number, range: { min: number; max: number }) =>
  Number.isInteger(value) && value >= range.min && value <= range.max;

export function isValidUnoSettings(settings: UnoSettings): boolean {
  const target = UNO_SETTINGS_LIMITS.targetScore;
  return (
    UNO_SCORING_MODES.includes(settings.scoring) &&
    isIntegerBetween(settings.targetScore, target) &&
    (settings.targetScore - target.min) % target.step === 0 &&
    (settings.turnSeconds === null ||
      isIntegerBetween(settings.turnSeconds, UNO_SETTINGS_LIMITS.turnSeconds))
  );
}

/** Converte um limite em segundos no horário-limite absoluto (ou `null` = sem limite). */
export function deadlineFrom(now: number, limitSec: number | null): number | null {
  return limitSec === null ? null : now + limitSec * 1000;
}
