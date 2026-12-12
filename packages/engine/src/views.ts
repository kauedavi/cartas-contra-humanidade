import type { BlackCard, WhiteCard } from './cards';
import { findPlayer, type PlayerId, type PlayerStatus } from './players';
import type { GameSettings } from './settings';
import type { GameState, Phase, Round } from './state';

/**
 * "Visões": o que cada jogador pode ver da partida (RNF-04).
 * O anfitrião envia a visão, nunca o estado completo: assim ninguém
 * descobre a mão dos outros nem o autor de uma resposta antes da hora.
 */

export interface PublicPlayer {
  readonly id: PlayerId;
  readonly name: string;
  readonly score: number;
  readonly status: PlayerStatus;
  readonly connected: boolean;
  readonly handSize: number;
}

/** Resposta anônima (durante o julgamento). */
export interface Answer {
  readonly cards: readonly WhiteCard[];
}

/** Resposta com o autor revelado (após o julgamento). */
export interface AttributedAnswer extends Answer {
  readonly playerId: PlayerId;
}

export interface RoundResult {
  readonly roundNumber: number;
  readonly czarId: PlayerId;
  readonly blackCard: BlackCard;
  readonly winnerId: PlayerId;
  readonly answers: readonly AttributedAnswer[];
}

export type PhaseView =
  | { readonly kind: 'lobby' }
  | { readonly kind: 'waitingForPlayers' }
  | {
      readonly kind: 'playing';
      readonly roundNumber: number;
      readonly czarId: PlayerId;
      readonly blackCard: BlackCard;
      readonly participants: readonly PlayerId[];
      /** Quem já jogou (sem mostrar as cartas). */
      readonly submittedIds: readonly PlayerId[];
      readonly deadline: number | null;
      /** As cartas que VOCÊ jogou nesta rodada, se já jogou. */
      readonly yourSubmission: readonly WhiteCard[] | null;
    }
  | {
      readonly kind: 'judging';
      readonly roundNumber: number;
      readonly czarId: PlayerId;
      readonly blackCard: BlackCard;
      readonly deadline: number | null;
      /** Uma posição por resposta; `null` = ainda não revelada. */
      readonly answers: readonly (Answer | null)[];
      readonly revealedCount: number;
    }
  | { readonly kind: 'roundOver'; readonly result: RoundResult }
  | { readonly kind: 'gameOver'; readonly result: RoundResult };

export interface PlayerView {
  readonly playerId: PlayerId;
  readonly hand: readonly WhiteCard[];
  readonly players: readonly PublicPlayer[];
  readonly settings: GameSettings;
  readonly phase: PhaseView;
}

export function getPlayerView(state: GameState, playerId: PlayerId): PlayerView {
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
    })),
    settings: state.settings,
    phase: viewPhase(state.phase, playerId),
  };
}

function viewPhase(phase: Phase, playerId: PlayerId): PhaseView {
  switch (phase.kind) {
    case 'lobby':
    case 'waitingForPlayers':
      return { kind: phase.kind };
    case 'playing': {
      const { round } = phase;
      return {
        kind: 'playing',
        roundNumber: round.number,
        czarId: round.czarId,
        blackCard: round.blackCard,
        participants: round.participants,
        submittedIds: round.submissions.map((s) => s.playerId),
        deadline: phase.deadline,
        yourSubmission: round.submissions.find((s) => s.playerId === playerId)?.cards ?? null,
      };
    }
    case 'judging':
      return {
        kind: 'judging',
        roundNumber: phase.round.number,
        czarId: phase.round.czarId,
        blackCard: phase.round.blackCard,
        deadline: phase.deadline,
        answers: phase.order.map((id, index) =>
          index < phase.revealedCount ? { cards: cardsOf(phase.round, id) } : null,
        ),
        revealedCount: phase.revealedCount,
      };
    case 'roundOver':
    case 'gameOver':
      return {
        kind: phase.kind,
        result: {
          roundNumber: phase.round.number,
          czarId: phase.round.czarId,
          blackCard: phase.round.blackCard,
          winnerId: phase.winnerId,
          answers: phase.order.map((id) => ({ playerId: id, cards: cardsOf(phase.round, id) })),
        },
      };
  }
}

function cardsOf(round: Round, playerId: PlayerId): readonly WhiteCard[] {
  return round.submissions.find((s) => s.playerId === playerId)?.cards ?? [];
}
