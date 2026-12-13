import type { BlackCard, Deck, WhiteCard } from './cards';
import { emptyPile, type Pile } from './pile';
import type { Player, PlayerId } from './players';
import type { RandomSource } from './random';
import { DEFAULT_SETTINGS, type GameSettings } from './settings';

/** Resposta de um jogador: as cartas na ordem em que devem ser lidas. */
export interface Submission {
  readonly playerId: PlayerId;
  readonly cards: readonly WhiteCard[];
}

/** Voto de um jogador no estilo "Deus Está Morto" (RC-03). */
export interface Vote {
  readonly voterId: PlayerId;
  /** Autor da resposta escolhida (o voto guarda o autor, não a posição). */
  readonly authorId: PlayerId;
}

export interface Round {
  readonly number: number;
  /** `null` no estilo "Deus Está Morto": não há Czar e todos jogam. */
  readonly czarId: PlayerId | null;
  readonly blackCard: BlackCard;
  /** Quem deve jogar nesta rodada (definido no início dela). */
  readonly participants: readonly PlayerId[];
  readonly submissions: readonly Submission[];
}

/** Momento da partida. Cada fase carrega só os dados que fazem sentido nela. */
export type Phase =
  | { readonly kind: 'lobby' }
  /** Partida em andamento, mas com menos de MIN_PLAYERS conectados. */
  | { readonly kind: 'waitingForPlayers' }
  | { readonly kind: 'playing'; readonly round: Round; readonly deadline: number | null }
  | {
      readonly kind: 'judging';
      readonly round: Round;
      /** Ordem embaralhada (anônima) em que as respostas são reveladas. */
      readonly order: readonly PlayerId[];
      readonly revealedCount: number;
      readonly deadline: number | null;
      /** Votos já dados (só no estilo "Deus Está Morto"). */
      readonly votes: readonly Vote[];
    }
  | {
      readonly kind: 'roundOver';
      readonly round: Round;
      readonly order: readonly PlayerId[];
      readonly winnerId: PlayerId;
      readonly votes: readonly Vote[];
    }
  | {
      readonly kind: 'gameOver';
      readonly round: Round;
      readonly order: readonly PlayerId[];
      readonly winnerId: PlayerId;
      readonly votes: readonly Vote[];
    };

export type PhaseKind = Phase['kind'];

export interface GameState {
  readonly settings: GameSettings;
  /** Todas as cartas dos baralhos escolhidos (fonte para montar os montes). */
  readonly library: { readonly black: readonly BlackCard[]; readonly white: readonly WhiteCard[] };
  /** Jogadores na ordem dos lugares da mesa (sentido horário). */
  readonly players: readonly Player[];
  readonly phase: Phase;
  readonly black: Pile<BlackCard>;
  readonly white: Pile<WhiteCard>;
  readonly roundNumber: number;
  readonly lastCzarId: PlayerId | null;
  readonly lastRoundWinnerId: PlayerId | null;
}

/** Dependências externas de uma ação: relógio e aleatoriedade (mantêm o motor puro). */
export interface ActionContext {
  /** Horário atual em milissegundos (relógio do anfitrião). */
  readonly now: number;
  readonly random: RandomSource;
}

export function createGame(decks: readonly Deck[], settings = DEFAULT_SETTINGS): GameState {
  return {
    settings,
    library: {
      black: decks.flatMap((deck) => deck.black),
      white: decks.flatMap((deck) => deck.white),
    },
    players: [],
    phase: { kind: 'lobby' },
    black: emptyPile(),
    white: emptyPile(),
    roundNumber: 0,
    lastCzarId: null,
    lastRoundWinnerId: null,
  };
}
