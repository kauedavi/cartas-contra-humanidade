import { drawAmount, isWild, type UnoCard, type UnoColor } from './cards';
import type { UnoHouseRules } from './settings';

/**
 * Como se responde a um +2/+4 pendente:
 * - `off`: não se responde (regra Acumular desligada; um +4 à espera de desafio só se paga);
 * - `classic`: Acumular (RUC-1), +2 sobre +2 e +4 sobre qualquer um, nunca +2 sobre +4;
 * - `mixed`: Acumular com a Sequência (RUC-7), +2 e +4 se misturam (+2 sobre +4 também).
 */
export type StackRule = 'off' | 'classic' | 'mixed';

/** A forma de responder ao acúmulo que as regras da casa ligadas permitem. */
export function stackRuleOf(rules: UnoHouseRules): StackRule {
  if (!rules.stacking) return 'off';
  return rules.drawSequence ? 'mixed' : 'classic';
}

/**
 * Pode jogar `card` agora? É a regra de descarte (RU-04), usada pelo motor e pela
 * interface (para destacar as cartas válidas).
 *
 * - Sem acúmulo: coringa sempre; senão, mesma cor que a cor atual, mesmo número ou mesmo símbolo do topo.
 * - Com acúmulo pendente (`drawPenalty > 0`): só as respostas que `stack` permite.
 */
export function isPlayable(
  card: UnoCard,
  top: UnoCard,
  color: UnoColor,
  drawPenalty = 0,
  stack: StackRule = 'classic',
): boolean {
  if (drawPenalty > 0) return canStackOn(card, top, stack);
  if (isWild(card)) return true;
  if (card.color === color) return true;
  if (card.kind === 'number') return top.kind === 'number' && top.value === card.value;
  return card.kind === top.kind;
}

function canStackOn(card: UnoCard, top: UnoCard, stack: StackRule): boolean {
  switch (stack) {
    case 'off':
      return false;
    case 'classic':
      return card.kind === 'wildDrawFour' || (card.kind === 'drawTwo' && top.kind === 'drawTwo');
    case 'mixed':
      return isDrawCard(card);
  }
}

/** +2 ou +4: cartas que fazem o próximo comprar. */
export function isDrawCard(card: UnoCard): boolean {
  return drawAmount(card) > 0;
}

/**
 * Corte (RUC-3): a carta é idêntica à outra (mesma cor e mesmo número ou símbolo)? Coringas
 * não valem: não têm cor própria.
 */
export function isIdenticalCard(card: UnoCard, top: UnoCard): boolean {
  if (isWild(card) || isWild(top)) return false;
  if (card.color !== top.color || card.kind !== top.kind) return false;
  return card.kind !== 'number' || (top.kind === 'number' && top.value === card.value);
}

/**
 * Espelho (RUC-6): a carta combina com a anterior se tiver a mesma cor, o mesmo número ou o
 * mesmo símbolo (Pular com Pular, +2 com +2, de qualquer cor). Coringas não entram: não têm cor
 * própria, e a cor da jogada só se escolhe na última carta.
 */
export function isMirrorMatch(card: UnoCard, previous: UnoCard): boolean {
  if (isWild(card) || isWild(previous)) return false;
  if (card.color === previous.color) return true;
  if (card.kind === 'number') return previous.kind === 'number' && previous.value === card.value;
  return card.kind === previous.kind;
}

/**
 * Na mesma jogada, `card` pode ir logo depois de `previous`? Com o Espelho (RUC-6), se combinar
 * com ela; com a Sequência (RUC-7), se as duas forem +2 ou +4 (de qualquer cor).
 */
export function canFollowInPlay(card: UnoCard, previous: UnoCard, rules: UnoHouseRules): boolean {
  if (rules.mirror && isMirrorMatch(card, previous)) return true;
  return rules.drawSequence && isDrawCard(previous) && isDrawCard(card);
}
