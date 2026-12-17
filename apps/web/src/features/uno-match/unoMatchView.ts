import {
  canBeTarget,
  canPlayCard,
  findEffect,
  isIdenticalCard,
  playContextOfView,
  type TargetNeed,
  type UnoCard,
  type UnoDirection,
  type UnoPhaseView,
  type UnoPublicPlayer,
} from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { cardLabel } from '@/shared/text/sunCards';

/** Nomes das cartas e das cores ficam em `shared/text` (a sala de admin também usa). */
export { COLOR_INFO, cardHint, cardLabel } from '@/shared/text/sunCards';

/**
 * Funções de apresentação do SUN: leem a visão enviada pelo anfitrião e respondem perguntas
 * da interface ("é a minha vez?", "que cartas posso jogar?"). Não decidem regra nenhuma:
 * a regra de descarte é a mesma função do motor (`canPlayCard`) e o anfitrião confere tudo.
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
 * comprada; com acúmulo pendente, só as respostas), com os efeitos dos pacotes na mesa (Trava
 * de Cor, Gravidade, Sol Nascente, Lua Cheia). No Apagão Solar, sem saber a cor, as coloridas
 * ficam acesas: errar faz comprar 2. Fora da vez, com o Corte (RUC-3), as idênticas à do topo.
 */
export function playableCardIds(view: UnoView): ReadonlySet<string> {
  const turn = turnOf(view);
  const context = playContextOfView(view);
  if (!turn || !context) return new Set();
  if (turn.currentId !== view.playerId) return jumpInCardIds(view, turn);
  const options = turn.drawnCardId
    ? view.hand.filter((card) => card.id === turn.drawnCardId)
    : view.hand;
  return new Set(options.filter((card) => canPlayCard(card, context)).map((card) => card.id));
}

/** Estou perdendo vezes (Congelar ou Mira)? Então também não corto. */
function isLosingTurns(view: UnoView, turn: TurnPhase): boolean {
  return (
    findEffect(turn.effects, 'frozen', view.playerId) !== undefined ||
    findEffect(turn.effects, 'marked', view.playerId) !== undefined
  );
}

/** Corte (RUC-3): fora da vez, as cartas idênticas à do topo, se eu estiver jogando a mão. */
function jumpInCardIds(view: UnoView, turn: TurnPhase): ReadonlySet<string> {
  const me = findMe(view);
  if (!view.settings.houseRules.jumpIn || me?.status !== 'active') return new Set();
  if (isLosingTurns(view, turn)) return new Set();
  return new Set(
    view.hand.filter((card) => isIdenticalCard(card, turn.topCard)).map((card) => card.id),
  );
}

/** Desafio do +4 (RUC-5): o +4 (ou +10) que acabei de receber pode ser desafiado? */
export function canChallenge(view: UnoView): boolean {
  const turn = turnOf(view);
  return turn?.currentId === view.playerId && turn.drawFourBy !== null;
}

/**
 * Quem pode ser o alvo da jogada: na troca de mãos (7, Troca de Deck), os outros jogadores da
 * mão; nas cartas de pacote com alvo, só os conectados (seção 2.7.1). A regra é a do motor.
 */
export function targetsFor(view: UnoView, need: TargetNeed): readonly UnoPublicPlayer[] {
  if (need === 'none') return [];
  return view.players.filter((player) => canBeTarget(view.players, need, view.playerId, player.id));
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
