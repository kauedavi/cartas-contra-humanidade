import { MAX_CARD_VALUE, drawAmount, isWild, type UnoCard, type UnoColor } from './cards';
import type { UnoHouseRules } from './settings';

/**
 * Como se responde a um acúmulo de compras pendente com outra carta de compra:
 * - `off`: não se responde com carta de compra (regra Acumular desligada; o acúmulo só espera
 *   pelo Desafio do +4 ou pelas respostas dos pacotes, como o Refletor);
 * - `classic`: Acumular (RUC-1), pela escada +2 < +4 < +6 < +10: responde quem joga uma carta
 *   igual ou maior que a última (nunca +2 sobre +4);
 * - `mixed`: Acumular com a Sequência (RUC-7), qualquer carta de compra responde qualquer outra.
 */
export type StackRule = 'off' | 'classic' | 'mixed';

/** A forma de responder ao acúmulo que as regras da casa ligadas permitem. */
export function stackRuleOf(rules: UnoHouseRules): StackRule {
  if (!rules.stacking) return 'off';
  return rules.drawSequence ? 'mixed' : 'classic';
}

/**
 * Tudo o que decide se uma carta pode ir para a mesa agora (monte com `playContextOf` ou
 * `playContextOfView`). O motor, a interface e os bots usam o mesmo contexto.
 */
export interface PlayContext {
  readonly top: UnoCard;
  /** Cor que vale agora; `null` quando está escondida pelo Apagão Solar para quem olha. */
  readonly color: UnoColor | null;
  readonly drawPenalty: number;
  /** A menor carta de compra que ainda responde ao acúmulo (a escada; 0 sem acúmulo). */
  readonly penaltyFloor: number;
  readonly stack: StackRule;
  /** Trava de Cor sobre quem joga: só essa cor vale, nem coringas. */
  readonly lockedColor: UnoColor | null;
  /** Gravidade: ninguém joga cartas sem cor. */
  readonly isGravity: boolean;
  /** Sol Nascente: cartas dessa cor entram sobre qualquer carta. */
  readonly risingColor: UnoColor | null;
  /** Lua Cheia: os números combinam com `9 − ele` (e números iguais deixam de combinar). */
  readonly isFullMoon: boolean;
}

/** Respostas dos pacotes ao acúmulo: valem em qualquer cor, com qualquer regra de acúmulo. */
const PENALTY_ANSWERS: ReadonlySet<UnoCard['kind']> = new Set([
  'reflect',
  'deflect',
  'nullify',
  'doubler',
]);

/**
 * Pode jogar `card` agora? É a regra de descarte (RU-04) com as regras da casa e os efeitos dos
 * pacotes. Com o Apagão Solar, para quem não sabe a cor, toda carta colorida "pode" ir: o
 * motor confere a cor escondida quando ela for jogada.
 *
 * - Com acúmulo pendente: só as respostas (cartas de compra pela `stack` e as dos pacotes).
 * - Sem acúmulo: coringa (fora da Gravidade); senão, mesma cor, mesmo número ou mesmo símbolo.
 */
export function canPlayCard(card: UnoCard, context: PlayContext): boolean {
  if (context.isGravity && isWild(card)) return false;
  if (context.drawPenalty > 0) return canAnswerPenalty(card, context);
  if (card.kind === 'doubler') return false;
  if (context.lockedColor !== null) return !isWild(card) && card.color === context.lockedColor;
  if (isWild(card)) return true;
  if (card.color === context.risingColor) return true;
  if (context.color === null || card.color === context.color) return true;
  return matchesTop(card, context);
}

/** Mesmo número (ou o número invertido, na Lua Cheia) ou mesmo símbolo do topo. */
function matchesTop(card: UnoCard, context: PlayContext): boolean {
  const { top } = context;
  if (card.kind !== 'number') return card.kind === top.kind;
  if (top.kind !== 'number') return false;
  return context.isFullMoon ? top.value === MAX_CARD_VALUE - card.value : top.value === card.value;
}

function canAnswerPenalty(card: UnoCard, context: PlayContext): boolean {
  if (PENALTY_ANSWERS.has(card.kind)) return true;
  const amount = drawAmount(card);
  if (amount === 0) return false;
  switch (context.stack) {
    case 'off':
      return false;
    case 'classic':
      return amount >= context.penaltyFloor;
    case 'mixed':
      return true;
  }
}

/** +2, +4, +6 ou +10: cartas que fazem o próximo comprar. */
export function isDrawCard(card: UnoCard): boolean {
  return drawAmount(card) > 0;
}

/**
 * Cartas que entram no Corte (RUC-3) e no Espelho (RUC-6): as coloridas do baralho base e,
 * dos pacotes, só o +6 (e o Eco, no Espelho). As outras cartas de pacote têm alvo ou ficam na
 * mesa, e repetir esses efeitos de uma vez seria forte demais (seção 2.7.5).
 */
const JUMP_IN_KINDS: ReadonlySet<UnoCard['kind']> = new Set([
  'number',
  'skip',
  'reverse',
  'drawTwo',
  'drawSix',
]);
const MIRROR_KINDS: ReadonlySet<UnoCard['kind']> = new Set([...JUMP_IN_KINDS, 'echo']);

/**
 * Corte (RUC-3): a carta é idêntica à outra (mesma cor e mesmo número ou símbolo)? Coringas e
 * cartas de pacote (menos o +6) não valem.
 */
export function isIdenticalCard(card: UnoCard, top: UnoCard): boolean {
  if (isWild(card) || isWild(top) || !JUMP_IN_KINDS.has(card.kind)) return false;
  if (card.color !== top.color || card.kind !== top.kind) return false;
  return card.kind !== 'number' || (top.kind === 'number' && top.value === card.value);
}

/**
 * Espelho (RUC-6): a carta combina com a anterior se tiver a mesma cor, o mesmo número ou o
 * mesmo símbolo (Pular com Pular, +2 com +2, de qualquer cor). Coringas não entram: não têm cor
 * própria, e a cor da jogada só se escolhe na última carta. Dos pacotes, só +6 e Eco entram.
 */
export function isMirrorMatch(card: UnoCard, previous: UnoCard): boolean {
  if (isWild(card) || isWild(previous)) return false;
  if (!MIRROR_KINDS.has(card.kind) || !MIRROR_KINDS.has(previous.kind)) return false;
  if (card.color === previous.color) return true;
  if (card.kind === 'number') return previous.kind === 'number' && previous.value === card.value;
  return card.kind === previous.kind;
}

/**
 * Na mesma jogada, `card` pode ir logo depois de `previous`? Com o Espelho (RUC-6), se combinar
 * com ela; com a Sequência (RUC-7), se as duas forem cartas de compra (de qualquer cor).
 */
export function canFollowInPlay(card: UnoCard, previous: UnoCard, rules: UnoHouseRules): boolean {
  if (rules.mirror && isMirrorMatch(card, previous)) return true;
  return rules.drawSequence && isDrawCard(previous) && isDrawCard(card);
}
