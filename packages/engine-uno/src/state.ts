import { emptyPile, type ActionContext, type Pile } from '@cah/game-kit';
import type { UnoCard, UnoCardId, UnoColor } from './cards';
import type { PlayerId, UnoPlayer } from './players';
import { DEFAULT_UNO_SETTINGS, type UnoSettings } from './settings';

/** Sentido da vez: 1 = horário (ordem dos lugares), −1 = anti-horário. */
export type UnoDirection = 1 | -1;

export const CLOCKWISE: UnoDirection = 1;

/**
 * +4 que o jogador da vez pode desafiar (RUC-5). Se o +4 era legal fica só com o motor:
 * a visão mostra apenas quem jogou.
 */
export interface DrawFourChallenge {
  readonly playedBy: PlayerId;
  /** Quem jogou não tinha nenhuma carta da cor que valia antes do +4. */
  readonly wasLegal: boolean;
}

/**
 * A última jogada da mão: quem jogou e as cartas, na ordem (a última é o topo). Com o Espelho
 * (RUC-6) e a Sequência (RUC-7), uma jogada pode ter várias cartas.
 */
export interface LastPlay {
  readonly playedBy: PlayerId;
  readonly cards: readonly UnoCard[];
}

/** A vez de um jogador, durante uma mão. */
export interface UnoTurn {
  readonly kind: 'turn';
  readonly currentId: PlayerId;
  readonly direction: UnoDirection;
  /** Cor que vale agora: a do topo ou, depois de um coringa, a escolhida. */
  readonly color: UnoColor;
  readonly deadline: number | null;
  /**
   * Carta que o jogador da vez acabou de comprar e pode jogar agora (só ela), ou `null`.
   * Se a carta comprada não serve, a vez passa sozinha e isto nunca fica preenchido.
   */
  readonly drawnCardId: UnoCardId | null;
  /** Cartas acumuladas por +2/+4 que o jogador da vez terá de comprar (RUC-1); 0 sem acúmulo. */
  readonly drawPenalty: number;
  /** Quem ficou com 1 carta sem avisar "SUN!" e ainda pode ser pego (RU-08). */
  readonly lastCardRisk: PlayerId | null;
  /** +4 recebido que o jogador da vez pode desafiar (RUC-5), ou `null`. */
  readonly drawFourChallenge: DrawFourChallenge | null;
  /** A última jogada; `null` enquanto o topo for a carta virada do monte no começo da mão. */
  readonly lastPlay: LastPlay | null;
}

/** Momento da partida. Cada fase carrega só os dados que fazem sentido nela. */
export type UnoPhase =
  | { readonly kind: 'lobby' }
  /**
   * Menos de 2 jogadores conectados (RU-23). `paused` guarda a vez interrompida, para a
   * mão continuar de onde parou; `null` quando não há mão em andamento.
   */
  | { readonly kind: 'waitingForPlayers'; readonly paused: UnoTurn | null }
  | UnoTurn
  | { readonly kind: 'handOver'; readonly winnerId: PlayerId; readonly points: number }
  | { readonly kind: 'gameOver'; readonly winnerId: PlayerId; readonly points: number };

export type UnoPhaseKind = UnoPhase['kind'];

export interface UnoGameState {
  readonly settings: UnoSettings;
  /** Jogadores na ordem dos lugares da mesa (sentido horário). */
  readonly players: readonly UnoPlayer[];
  readonly phase: UnoPhase;
  /** Monte de compra e descarte. O topo do descarte é o último item de `discardPile`. */
  readonly pile: Pile<UnoCard>;
  readonly handNumber: number;
  /** Quem venceu a mão anterior: a próxima começa pelo jogador depois dele (RU-03). */
  readonly lastHandWinnerId: PlayerId | null;
  /**
   * Migração (seção 4.4): quem ainda está com uma mão provisória (cartas do monte no lugar da
   * mão verdadeira, que só o próprio jogador conhece) e ainda não voltou para contar qual era.
   */
  readonly placeholderHands: readonly PlayerId[];
}

/** Relógio e aleatoriedade de uma ação (vem do `@cah/game-kit`, comum aos motores). */
export type { ActionContext };

export function createUnoGame(settings: UnoSettings = DEFAULT_UNO_SETTINGS): UnoGameState {
  return {
    settings,
    players: [],
    phase: { kind: 'lobby' },
    pile: emptyPile(),
    handNumber: 0,
    lastHandWinnerId: null,
    placeholderHands: [],
  };
}

/** Há uma mão em andamento (as cartas estão nas mãos), mesmo que pausada? */
export function hasHandInProgress(state: UnoGameState): boolean {
  const { phase } = state;
  return phase.kind === 'turn' || (phase.kind === 'waitingForPlayers' && phase.paused !== null);
}

/** Carta do topo do descarte. Durante uma mão ela sempre existe. */
export function topCard(state: UnoGameState): UnoCard {
  const top = state.pile.discardPile.at(-1);
  if (!top) throw new Error('O descarte está vazio: não há mão em andamento');
  return top;
}
