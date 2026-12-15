import { isWild, type UnoCard, type UnoColor } from './cards';

/**
 * Pode jogar `card` agora? É a regra de descarte (RU-04), usada pelo motor e pela
 * interface (para destacar as cartas válidas).
 *
 * - Sem acúmulo: coringa sempre; senão, mesma cor que a cor atual, mesmo número ou mesmo símbolo do topo.
 * - Com acúmulo pendente (`drawPenalty > 0`, RUC-1): só +4, ou +2 sobre +2 (nunca +2 sobre +4);
 *   `canStack = false` (regra Acumular desligada) não deixa responder.
 */
export function isPlayable(
  card: UnoCard,
  top: UnoCard,
  color: UnoColor,
  drawPenalty = 0,
  canStack = true,
): boolean {
  // Sem a regra Acumular, um +4 pendente (à espera de desafio, RUC-5) só se paga comprando.
  if (drawPenalty > 0) return canStack && canStackOn(card, top);
  if (isWild(card)) return true;
  if (card.color === color) return true;
  if (card.kind === 'number') return top.kind === 'number' && top.value === card.value;
  return card.kind === top.kind;
}

function canStackOn(card: UnoCard, top: UnoCard): boolean {
  if (card.kind === 'wildDrawFour') return true;
  return card.kind === 'drawTwo' && top.kind === 'drawTwo';
}

/**
 * Corte (RUC-3): a carta é idêntica à do topo (mesma cor e mesmo número ou símbolo)?
 * Coringas não valem: não têm cor própria.
 */
export function isIdenticalCard(card: UnoCard, top: UnoCard): boolean {
  if (isWild(card) || isWild(top)) return false;
  if (card.color !== top.color || card.kind !== top.kind) return false;
  return card.kind !== 'number' || (top.kind === 'number' && top.value === card.value);
}
