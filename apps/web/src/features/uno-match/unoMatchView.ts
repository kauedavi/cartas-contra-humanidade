import {
  isIdenticalCard,
  isPlayable,
  isWild,
  stackRuleOf,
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
 * Cartas que posso jogar agora (RUV-2): na minha vez, as que combinam (depois de comprar, só a
 * comprada; com acúmulo pendente, só as respostas de +2/+4). Fora da vez, com o Corte (RUC-3),
 * as idênticas à do topo.
 */
export function playableCardIds(view: UnoView): ReadonlySet<string> {
  const turn = turnOf(view);
  if (!turn) return new Set();
  if (turn.currentId !== view.playerId) return jumpInCardIds(view, turn);
  const options = turn.drawnCardId
    ? view.hand.filter((card) => card.id === turn.drawnCardId)
    : view.hand;
  const stack = stackRuleOf(view.settings.houseRules);
  return new Set(
    options
      .filter((card) => isPlayable(card, turn.topCard, turn.color, turn.drawPenalty, stack))
      .map((card) => card.id),
  );
}

/** Corte (RUC-3): fora da vez, as cartas idênticas à do topo, se eu estiver jogando a mão. */
function jumpInCardIds(view: UnoView, turn: TurnPhase): ReadonlySet<string> {
  const me = findMe(view);
  if (!view.settings.houseRules.jumpIn || me?.status !== 'active') return new Set();
  return new Set(
    view.hand.filter((card) => isIdenticalCard(card, turn.topCard)).map((card) => card.id),
  );
}

/** Desafio do +4 (RUC-5): o +4 que acabei de receber pode ser desafiado? */
export function canChallenge(view: UnoView): boolean {
  const turn = turnOf(view);
  return turn?.currentId === view.playerId && turn.drawFourBy !== null;
}

/** Com quem dá para trocar de mão ao jogar um 7 (RUC-4): os outros jogadores da mão. */
export function swapTargets(view: UnoView): readonly UnoPublicPlayer[] {
  return view.players.filter((player) => player.id !== view.playerId && player.status === 'active');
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

/**
 * Dá para gritar "SUN!"? Com 1 carta, ou na própria vez antes de uma jogada que deixa 1 carta:
 * com 2 na mão ou, montando uma jogada de várias cartas (Espelho/Sequência), quando sobrar 1.
 */
export function canCallSun(view: UnoView, playing = 1): boolean {
  const me = findMe(view);
  if (!turnOf(view) || !me || me.calledLastCard) return false;
  return view.hand.length === 1 || (view.hand.length - playing === 1 && isMyTurn(view));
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

const KIND_NAME = {
  skip: 'Pular',
  reverse: 'Inverter',
  drawTwo: '+2',
  wild: 'Coringa',
  wildDrawFour: 'Coringa +4',
  deckSwap: 'Troca de Deck',
} as const;

/** Nome da carta para leitores de tela e dicas (ex.: "7 Rosa", "Pular Ciano", "Coringa +4"). */
export function cardLabel(card: UnoCard): string {
  if (isWild(card)) return KIND_NAME[card.kind];
  const name = card.kind === 'number' ? String(card.value) : KIND_NAME[card.kind];
  return `${name} ${COLOR_INFO[card.color].label}`;
}

/** Como uma carta está na mão agora (para o nome do botão, lido por leitores de tela). */
export interface HandCardState {
  readonly isPlayable: boolean;
  /** Posição na jogada de várias cartas em montagem (1, 2...), ou `null`. */
  readonly order: number | null;
  /** Montando uma jogada de várias cartas (Espelho/Sequência). */
  readonly isChaining: boolean;
}

/** Nome do botão de uma carta da mão: diz o que acontece ao clicar. */
export function handCardLabel(card: UnoCard, state: HandCardState): string {
  const label = cardLabel(card);
  if (state.order !== null) return `${label}: ${state.order}ª carta da jogada (clique para tirar)`;
  if (!state.isPlayable) return label;
  return state.isChaining ? `Juntar ${label} à jogada` : `Jogar ${label}`;
}

export function directionLabel(direction: UnoDirection): string {
  return direction === 1 ? 'Sentido horário' : 'Sentido anti-horário';
}
