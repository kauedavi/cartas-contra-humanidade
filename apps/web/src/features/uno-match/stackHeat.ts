import type { UnoView } from '@cah/protocol';
import { turnOf } from './unoMatchView';

/**
 * "Calor" do acúmulo de +2/+4: quanto mais cartas acumuladas, mais forte a chama na mesa.
 * Até 6 é fogo comum; passou de 6, ciano forte; de 10 em diante, roxo e a casa treme de leve;
 * de 20 em diante, vermelho, a casa treme mais e quem vai receber fica desesperado.
 * Só apresentação: quem decide o acúmulo é o anfitrião (`drawPenalty` da visão).
 */

export type HeatTier = 'ember' | 'cyan' | 'purple' | 'red';

/** Quanto o cenário treme. */
export type QuakeLevel = 'none' | 'light' | 'strong';

/** Acúmulo a partir do qual a chama fica ciano ("passou de 6"). */
export const CYAN_FROM = 7;
/** Acúmulo a partir do qual a chama fica roxa e a casa começa a tremer. */
export const PURPLE_FROM = 10;
/** Acúmulo a partir do qual a chama fica vermelha, a casa treme mais e vem o desespero. */
export const RED_FROM = 20;

export interface StackHeat {
  /** Total de cartas acumuladas. */
  readonly amount: number;
  readonly tier: HeatTier;
  /** De 0 a 1: tamanho e brilho da chama (cheia a partir de `RED_FROM`). */
  readonly strength: number;
  readonly quake: QuakeLevel;
  /** Quem vai receber as cartas se não responder: o jogador da vez. */
  readonly targetId: string;
  /** Se o acúmulo já está no vermelho, quem vai receber fica com cara de desespero. */
  readonly isDesperate: boolean;
}

/** O acúmulo em andamento, ou `null` se não há +2/+4 esperando resposta. */
export function stackHeatOf(view: UnoView): StackHeat | null {
  const turn = turnOf(view);
  if (!turn || turn.drawPenalty <= 0) return null;
  const amount = turn.drawPenalty;
  const tier = heatTierOf(amount);
  return {
    amount,
    tier,
    strength: Math.min(1, amount / RED_FROM),
    quake: tier === 'red' ? 'strong' : tier === 'purple' ? 'light' : 'none',
    targetId: turn.currentId,
    isDesperate: tier === 'red',
  };
}

export function heatTierOf(amount: number): HeatTier {
  if (amount >= RED_FROM) return 'red';
  if (amount >= PURPLE_FROM) return 'purple';
  if (amount >= CYAN_FROM) return 'cyan';
  return 'ember';
}

/** Quem está desesperado agora (vai receber um acúmulo no vermelho), ou `null`. */
export function desperateIdOf(heat: StackHeat | null): string | null {
  return heat?.isDesperate ? heat.targetId : null;
}
