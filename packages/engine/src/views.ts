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
  /** Rodada da última troca de cartas (público: também serve para a migração de anfitrião). */
  readonly lastHandSwapRound: number | null;
}

/** Resposta anônima (durante o julgamento). */
export interface Answer {
  readonly cards: readonly WhiteCard[];
}

/** Resposta com o autor revelado (após o julgamento). */
export interface AttributedAnswer extends Answer {
  readonly playerId: PlayerId;
  /** Votos recebidos ("Deus Está Morto"; no estilo padrão é sempre 0). */
  readonly votes: number;
}

export interface RoundResult {
  readonly roundNumber: number;
  /** `null` no estilo "Deus Está Morto" (sem Czar). */
  readonly czarId: PlayerId | null;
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
      readonly czarId: PlayerId | null;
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
      readonly czarId: PlayerId | null;
      readonly blackCard: BlackCard;
      readonly deadline: number | null;
      /** Uma posição por resposta; `null` = ainda não revelada. */
      readonly answers: readonly (Answer | null)[];
      readonly revealedCount: number;
      /** "Deus Está Morto": quem já votou (sem mostrar em quem). */
      readonly votedIds: readonly PlayerId[];
      /** "Deus Está Morto": você pode votar nesta rodada? */
      readonly canVote: boolean;
      /** Posição da SUA resposta (para não votar nela), se você jogou. */
      readonly yourAnswerIndex: number | null;
      /** Posição em que VOCÊ votou, se já votou. */
      readonly yourVote: number | null;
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
      lastHandSwapRound: p.lastHandSwapRound,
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
    case 'judging': {
      const yourVote = phase.votes.find((v) => v.voterId === playerId);
      const yourAnswerIndex = phase.order.indexOf(playerId);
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
        votedIds: phase.votes.map((v) => v.voterId),
        canVote: phase.round.czarId === null && phase.round.participants.includes(playerId),
        yourAnswerIndex: yourAnswerIndex === -1 ? null : yourAnswerIndex,
        yourVote: yourVote ? phase.order.indexOf(yourVote.authorId) : null,
      };
    }
    case 'roundOver':
    case 'gameOver':
      return {
        kind: phase.kind,
        result: {
          roundNumber: phase.round.number,
          czarId: phase.round.czarId,
          blackCard: phase.round.blackCard,
          winnerId: phase.winnerId,
          answers: phase.order.map((id) => ({
            playerId: id,
            cards: cardsOf(phase.round, id),
            votes: phase.votes.filter((v) => v.authorId === id).length,
          })),
        },
      };
  }
}

function cardsOf(round: Round, playerId: PlayerId): readonly WhiteCard[] {
  return round.submissions.find((s) => s.playerId === playerId)?.cards ?? [];
}
