import {
  giftCountFor,
  isTargetedKind,
  isWild,
  needsSwapTarget,
  playEffectKinds,
  targetNeedOf,
  type TargetNeed,
  type UnoCard,
  type UnoCardKind,
  type UnoColor,
} from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { turnOf } from './unoMatchView';

/**
 * O que falta decidir antes de enviar uma jogada: a cor do coringa, o alvo (troca de mão ou
 * carta de pacote com alvo) e as cartas do Presente de Grego, nessa ordem. As regras (quem
 * pede alvo, quantas cartas dar) são as do motor; o anfitrião confere tudo de novo.
 */

export interface PlayChoices {
  readonly color?: UnoColor;
  readonly targetId?: string;
  readonly giftIds?: readonly string[];
}

export type PlayStep = 'color' | 'target' | 'gift' | 'ready';

/** O efeito de cada carta da jogada (o Eco copia o da carta anterior). */
function effectKindsOf(view: UnoView, played: readonly UnoCard[]) {
  return playEffectKinds(played, turnOf(view)?.topEffect ?? null);
}

/** Que alvo a jogada pede. */
export function targetNeedFor(view: UnoView, played: readonly UnoCard[]): TargetNeed {
  return targetNeedOf(view.settings.houseRules, played, effectKindsOf(view, played));
}

/** Quantas cartas o Presente de Grego da jogada dá (0 sem Presente). */
export function giftCountOf(view: UnoView, played: readonly UnoCard[]): number {
  if (!effectKindsOf(view, played).includes('gift')) return 0;
  return giftCountFor(view.hand.length - played.length);
}

/** A próxima escolha que falta, ou `ready` para enviar. */
export function nextPlayStep(
  view: UnoView,
  played: readonly UnoCard[],
  choices: PlayChoices,
): PlayStep {
  const last = played.at(-1);
  if (choices.color === undefined && last && isWild(last)) return 'color';
  if (choices.targetId === undefined && targetNeedFor(view, played) !== 'none') return 'target';
  if (choices.giftIds === undefined && giftCountOf(view, played) > 0) return 'gift';
  return 'ready';
}

/** A carta da jogada que pede o alvo (a de pacote com alvo, o 7 ou a Troca de Deck). */
export function targetCardOf(
  view: UnoView,
  played: readonly UnoCard[],
): { readonly card: UnoCard; readonly kind: UnoCardKind | 'swap' } | null {
  const kinds = effectKindsOf(view, played);
  const index = kinds.findIndex(isTargetedKind);
  const kind = kinds[index];
  const card = played[index];
  if (kind && card) return { card, kind };
  const rules = view.settings.houseRules;
  const exchange = played.findLast((c) => needsSwapTarget(rules, c));
  return exchange ? { card: exchange, kind: 'swap' } : null;
}

/** As cartas que sobram na mão depois da jogada (de onde saem os presentes). */
export function remainingAfter(view: UnoView, played: readonly UnoCard[]): readonly UnoCard[] {
  const used = new Set(played.map((card) => card.id));
  return view.hand.filter((card) => !used.has(card.id));
}
