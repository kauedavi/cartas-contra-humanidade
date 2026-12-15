import {
  isPlayable,
  isWild,
  type UnoCard,
  type UnoColor,
  type UnoDirection,
  type UnoPhaseView,
  type UnoPublicPlayer,
} from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';

/**
 * Funções de apresentação do SUN: leem a visão enviada pelo anfitrião e respondem perguntas
 * da interface ("é a minha vez?", "que cartas posso jogar?"). Não decidem regra nenhuma:
 * a regra de descarte é a mesma função do motor (`isPlayable`) e o anfitrião confere tudo.
 */

export type TurnPhase = Extract<UnoPhaseView, { kind: 'turn' }>;
export type HandResultPhase = Extract<UnoPhaseView, { kind: 'handOver' | 'gameOver' }>;

/** A vez em andamento, ou `null` (fim de mão, pausa...). */
export function turnOf(view: UnoView): TurnPhase | null {
  return view.phase.kind === 'turn' ? view.phase : null;
}

export function findMe(view: UnoView): UnoPublicPlayer | undefined {
  return view.players.find((player) => player.id === view.playerId);
}

export function isMyTurn(view: UnoView): boolean {
  return turnOf(view)?.currentId === view.playerId;
}

/**
 * Cartas que posso jogar agora (RUV-2): só na minha vez; depois de comprar, só a comprada;
 * com acúmulo pendente, só as respostas de +2/+4.
 */
export function playableCardIds(view: UnoView): ReadonlySet<string> {
  const turn = turnOf(view);
  if (!turn || turn.currentId !== view.playerId) return new Set();
  const options = turn.drawnCardId
    ? view.hand.filter((card) => card.id === turn.drawnCardId)
    : view.hand;
  return new Set(
    options
      .filter((card) => isPlayable(card, turn.topCard, turn.color, turn.drawPenalty))
      .map((card) => card.id),
  );
}

/** O que os botões da vez permitem: comprar (uma vez por vez) e passar (só depois de comprar). */
export function turnActions(view: UnoView): { canDraw: boolean; canPass: boolean } {
  const turn = turnOf(view);
  const isMine = turn?.currentId === view.playerId;
  return {
    canDraw: isMine && turn.drawnCardId === null,
    canPass: isMine && turn.drawnCardId !== null,
  };
}

/** Dá para gritar "SUN!"? Com 1 carta, ou com 2 na própria vez (antes de jogar a penúltima). */
export function canCallSun(view: UnoView): boolean {
  const me = findMe(view);
  if (!turnOf(view) || !me || me.calledLastCard) return false;
  return view.hand.length === 1 || (view.hand.length === 2 && isMyTurn(view));
}

/** Quem ficou com 1 carta sem avisar e ainda pode ser pego com "Pegou!" (nunca você mesmo). */
export function catchTargetId(view: UnoView): string | null {
  const risk = turnOf(view)?.lastCardRisk ?? null;
  return risk === view.playerId ? null : risk;
}

/** Nome e ícone de cada cor: a cor nunca aparece sozinha (acessibilidade, RUV-6). */
export const COLOR_INFO: Readonly<Record<UnoColor, { label: string; icon: string }>> = {
  cyan: { label: 'Ciano', icon: '💧' },
  pink: { label: 'Rosa', icon: '♥' },
  yellow: { label: 'Amarelo', icon: '☀' },
  purple: { label: 'Roxo', icon: '★' },
};

const KIND_TEXT = {
  skip: { symbol: '⊘', name: 'Pular' },
  reverse: { symbol: '⇄', name: 'Inverter' },
  drawTwo: { symbol: '+2', name: '+2' },
  wild: { symbol: '☀', name: 'Coringa' },
  wildDrawFour: { symbol: '+4', name: 'Coringa +4' },
} as const;

/** O desenho do meio da carta: o número ou o símbolo do efeito. */
export function cardSymbol(card: UnoCard): string {
  return card.kind === 'number' ? String(card.value) : KIND_TEXT[card.kind].symbol;
}

/** Nome da carta para leitores de tela e dicas (ex.: "7 Rosa", "Pular Ciano", "Coringa +4"). */
export function cardLabel(card: UnoCard): string {
  if (isWild(card)) return KIND_TEXT[card.kind].name;
  const name = card.kind === 'number' ? String(card.value) : KIND_TEXT[card.kind].name;
  return `${name} ${COLOR_INFO[card.color].label}`;
}

export function directionLabel(direction: UnoDirection): string {
  return direction === 1 ? 'Sentido horário' : 'Sentido anti-horário';
}
