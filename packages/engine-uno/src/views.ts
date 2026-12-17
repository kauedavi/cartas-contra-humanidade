import type { UnoCard, UnoCardId, UnoCardKind, UnoColor } from './cards';
import { findEffect, publicEffects, type UnoPublicEffect } from './effects';
import { findPlayer, type PlayerId, type UnoPlayerStatus } from './players';
import type { UnoSettings } from './settings';
import {
  topCard,
  type LastPlay,
  type UnoDirection,
  type UnoGameState,
  type UnoMiss,
  type UnoTurn,
} from './state';

/**
 * "Visões": o que cada jogador pode ver da partida (seção 2.6).
 * O anfitrião envia a visão, nunca o estado completo: ninguém vê a mão dos outros
 * nem a ordem do monte. As exceções são dos pacotes (seção 2.7): a Mão Aberta mostra a mão do
 * alvo a todos e o Telescópio mostra a mão do alvo só a quem espiou.
 */

export interface UnoPublicPlayer {
  readonly id: PlayerId;
  readonly name: string;
  readonly score: number;
  readonly status: UnoPlayerStatus;
  readonly connected: boolean;
  readonly handSize: number;
  readonly calledLastCard: boolean;
}

/** As cartas de um jogador mostradas a quem vê (fim da mão, Mão Aberta). */
export interface UnoRevealedHand {
  readonly playerId: PlayerId;
  readonly cards: readonly UnoCard[];
}

/** Telescópio: a mão que você está espiando, como está agora, e até quando. */
export interface UnoPeekView extends UnoRevealedHand {
  readonly until: number;
}

export type UnoPhaseView =
  | { readonly kind: 'lobby' }
  | { readonly kind: 'waitingForPlayers' }
  | {
      readonly kind: 'turn';
      readonly currentId: PlayerId;
      readonly direction: UnoDirection;
      /** Cor que vale agora; `null` durante o Apagão Solar para quem não escolheu a cor. */
      readonly color: UnoColor | null;
      readonly topCard: UnoCard;
      readonly deadline: number | null;
      readonly drawPenalty: number;
      /** A escada do acúmulo: a menor carta de compra que ainda responde (0 sem acúmulo). */
      readonly penaltyFloor: number;
      /** Quem mandou o acúmulo pendente (o Refletor devolve para ele). */
      readonly penaltyFrom: PlayerId | null;
      readonly lastCardRisk: PlayerId | null;
      /** Quem jogou o +4 que o jogador da vez pode desafiar (RUC-5); se era legal, não se mostra. */
      readonly drawFourBy: PlayerId | null;
      /** A carta que VOCÊ acabou de comprar e pode jogar; `null` para os outros jogadores. */
      readonly drawnCardId: UnoCardId | null;
      /** Quem fez a última jogada e com que cartas (a última é o topo); `null` no começo da mão. */
      readonly lastPlay: LastPlay | null;
      /** O efeito que um Eco jogado agora repetiria; `null` = nenhum. */
      readonly topEffect: UnoCardKind | null;
      /** Efeitos dos pacotes na mesa (o Telescópio fica de fora: só quem espiou sabe). */
      readonly effects: readonly UnoPublicEffect[];
      /** Mãos à vista de todos pela Mão Aberta, como estão agora. */
      readonly revealedHands: readonly UnoRevealedHand[];
      /** Telescópio: a mão que VOCÊ está espiando; `null` para os outros. */
      readonly peek: UnoPeekView | null;
      /** Apagão Solar: a tentativa errada que passou a vez; `null` se não houve. */
      readonly miss: UnoMiss | null;
    }
  | {
      readonly kind: 'handOver' | 'gameOver';
      readonly winnerId: PlayerId;
      readonly points: number;
      /** Quem ficou com o Cometa e deu pontos extras ao vencedor (já somados em `points`). */
      readonly cometHolderId: PlayerId | null;
      readonly topCard: UnoCard;
      /** No fim da mão as cartas que sobraram são mostradas a todos (contagem de pontos). */
      readonly hands: readonly UnoRevealedHand[];
    };

export interface UnoPlayerView {
  readonly playerId: PlayerId;
  readonly hand: readonly UnoCard[];
  readonly players: readonly UnoPublicPlayer[];
  readonly settings: UnoSettings;
  readonly handNumber: number;
  readonly drawPileSize: number;
  readonly phase: UnoPhaseView;
}

export function getUnoPlayerView(state: UnoGameState, playerId: PlayerId): UnoPlayerView {
  return {
    playerId,
    hand: findPlayer(state.players, playerId)?.hand ?? [],
    players: state.players.map((p) => ({
      id: p.id,
      name: p.name,
      score: p.score,
      status: p.status,
      connected: p.connected,
      handSize: p.hand.length,
      calledLastCard: p.calledLastCard,
    })),
    settings: state.settings,
    handNumber: state.handNumber,
    drawPileSize: state.pile.drawPile.length,
    phase: viewPhase(state, playerId),
  };
}

function viewPhase(state: UnoGameState, playerId: PlayerId): UnoPhaseView {
  const { phase } = state;
  switch (phase.kind) {
    case 'lobby':
      return { kind: 'lobby' };
    case 'waitingForPlayers':
      return { kind: 'waitingForPlayers' };
    case 'turn':
      return viewTurn(state, phase, playerId);
    case 'handOver':
    case 'gameOver':
      return {
        kind: phase.kind,
        winnerId: phase.winnerId,
        points: phase.points,
        cometHolderId: phase.cometHolderId,
        topCard: topCard(state),
        hands: state.players
          .filter((p) => p.hand.length > 0)
          .map((p) => ({ playerId: p.id, cards: p.hand })),
      };
  }
}

function viewTurn(state: UnoGameState, turn: UnoTurn, playerId: PlayerId): UnoPhaseView {
  const blackout = findEffect(turn.effects, 'blackout');
  const peek = findEffect(turn.effects, 'peek', playerId);
  const handOf = (id: PlayerId) => findPlayer(state.players, id)?.hand ?? [];
  return {
    kind: 'turn',
    currentId: turn.currentId,
    direction: turn.direction,
    color: blackout && blackout.ownerId !== playerId ? null : turn.color,
    topCard: topCard(state),
    deadline: turn.deadline,
    drawPenalty: turn.drawPenalty,
    penaltyFloor: turn.penaltyFloor,
    penaltyFrom: turn.penaltyFrom,
    lastCardRisk: turn.lastCardRisk,
    drawFourBy: turn.drawFourChallenge?.playedBy ?? null,
    drawnCardId: turn.currentId === playerId ? turn.drawnCardId : null,
    lastPlay: turn.lastPlay,
    topEffect: turn.topEffect,
    effects: publicEffects(turn.effects),
    revealedHands: turn.effects.flatMap((effect) =>
      effect.kind === 'openHand'
        ? [{ playerId: effect.playerId, cards: handOf(effect.playerId) }]
        : [],
    ),
    peek: peek
      ? { playerId: peek.playerId, cards: handOf(peek.playerId), until: peek.until }
      : null,
    miss: turn.miss,
  };
}
