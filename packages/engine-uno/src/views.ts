import type { UnoCard, UnoCardId, UnoColor } from './cards';
import { findPlayer, type PlayerId, type UnoPlayerStatus } from './players';
import type { UnoSettings } from './settings';
import { topCard, type LastPlay, type UnoDirection, type UnoGameState } from './state';

/**
 * "Visões": o que cada jogador pode ver da partida (seção 2.6).
 * O anfitrião envia a visão, nunca o estado completo: ninguém vê a mão dos outros
 * nem a ordem do monte.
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

/** Cartas que sobraram com um jogador no fim da mão (para a contagem de pontos). */
export interface UnoRevealedHand {
  readonly playerId: PlayerId;
  readonly cards: readonly UnoCard[];
}

export type UnoPhaseView =
  | { readonly kind: 'lobby' }
  | { readonly kind: 'waitingForPlayers' }
  | {
      readonly kind: 'turn';
      readonly currentId: PlayerId;
      readonly direction: UnoDirection;
      readonly color: UnoColor;
      readonly topCard: UnoCard;
      readonly deadline: number | null;
      readonly drawPenalty: number;
      readonly lastCardRisk: PlayerId | null;
      /** Quem jogou o +4 que o jogador da vez pode desafiar (RUC-5); se era legal, não se mostra. */
      readonly drawFourBy: PlayerId | null;
      /** A carta que VOCÊ acabou de comprar e pode jogar; `null` para os outros jogadores. */
      readonly drawnCardId: UnoCardId | null;
      /** Quem fez a última jogada e com que cartas (a última é o topo); `null` no começo da mão. */
      readonly lastPlay: LastPlay | null;
    }
  | {
      readonly kind: 'handOver' | 'gameOver';
      readonly winnerId: PlayerId;
      readonly points: number;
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
      return {
        kind: 'turn',
        currentId: phase.currentId,
        direction: phase.direction,
        color: phase.color,
        topCard: topCard(state),
        deadline: phase.deadline,
        drawPenalty: phase.drawPenalty,
        lastCardRisk: phase.lastCardRisk,
        drawFourBy: phase.drawFourChallenge?.playedBy ?? null,
        drawnCardId: phase.currentId === playerId ? phase.drawnCardId : null,
        lastPlay: phase.lastPlay,
      };
    case 'handOver':
    case 'gameOver':
      return {
        kind: phase.kind,
        winnerId: phase.winnerId,
        points: phase.points,
        topCard: topCard(state),
        hands: state.players
          .filter((p) => p.hand.length > 0)
          .map((p) => ({ playerId: p.id, cards: p.hand })),
      };
  }
}
