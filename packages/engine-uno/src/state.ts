import { emptyPile, type ActionContext, type Pile } from '@cah/game-kit';
import type { UnoCard, UnoCardId, UnoCardKind, UnoColor } from './cards';
import type { UnoEffect } from './effects';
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
  /** Quanto compra quem blefou: 4 no +4 e 10 no +10 (Supernova). */
  readonly amount: number;
}

/** As cartas que um jogador virou no Duelo (Supernova), até sair um número. */
export interface DuelFlip {
  readonly playerId: PlayerId;
  readonly cards: readonly UnoCard[];
}

/**
 * O que uma jogada com carta de pacote (seção 2.7) causou, para todos verem na mesa. Só fica o
 * que não dá para deduzir das cartas e dos efeitos: as cartas trocadas de mão aparecem só em
 * quantidade (a privacidade das mãos continua valendo).
 */
export type UnoPlayNote =
  /** O Escudo Orbital de `playerId` bloqueou um ataque desta jogada (e se gastou). */
  | { readonly kind: 'shielded'; readonly playerId: PlayerId }
  /** `playerId` comprou `count` cartas por causa da jogada. */
  | { readonly kind: 'drew'; readonly playerId: PlayerId; readonly count: number }
  /** Assalto: quem jogou pegou `count` cartas do alvo. */
  | { readonly kind: 'stole'; readonly count: number }
  /** Presente de Grego: quem jogou deu `count` cartas ao alvo. */
  | { readonly kind: 'gave'; readonly count: number }
  /** Eco: repetiu o efeito deste tipo de carta (`null`: não havia efeito para repetir). */
  | { readonly kind: 'echoed'; readonly cardKind: UnoCardKind | null }
  /** Duelo: o que cada um virou e quem perdeu (`null` = empate). */
  | {
      readonly kind: 'duel';
      readonly flips: readonly DuelFlip[];
      readonly loserId: PlayerId | null;
    }
  /** A Constelação de quem jogou se cumpriu (`true`) ou se apagou (`false`). */
  | { readonly kind: 'constellation'; readonly isComplete: boolean }
  /** O Cometa passou para `playerId` (`null`: desfez-se num Escudo Orbital). */
  | { readonly kind: 'comet'; readonly playerId: PlayerId | null }
  /** Buraco Negro: todas as mãos foram juntadas e redistribuídas. */
  | { readonly kind: 'blackHole' };

/**
 * A última jogada da mão: quem jogou e as cartas, na ordem (a última é o topo). Com o Espelho
 * (RUC-6) e a Sequência (RUC-7), uma jogada pode ter várias cartas; a Erupção Solar leva junto
 * os números da cor dela (antes dela).
 */
export interface LastPlay {
  readonly playedBy: PlayerId;
  readonly cards: readonly UnoCard[];
  /** O alvo escolhido (7, Troca de Deck e cartas de pacote com alvo). */
  readonly targetId?: PlayerId;
  /** O que a jogada causou (cartas de pacote); ausente quando não há nada a contar. */
  readonly notes?: readonly UnoPlayNote[];
}

/** Apagão Solar: a carta que alguém tentou jogar sem acertar a cor escondida. */
export interface UnoMiss {
  readonly playerId: PlayerId;
  readonly card: UnoCard;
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
  /**
   * A escada do acúmulo (+2 < +4 < +6 < +10): quanto vale a última carta de compra, a menor que
   * ainda responde ao acúmulo. 0 sem acúmulo.
   */
  readonly penaltyFloor: number;
  /** Quem mandou o acúmulo pendente (o Refletor devolve para ele); `null` sem acúmulo. */
  readonly penaltyFrom: PlayerId | null;
  /** Quem ficou com 1 carta sem avisar "SUN!" e ainda pode ser pego (RU-08). */
  readonly lastCardRisk: PlayerId | null;
  /** +4 recebido que o jogador da vez pode desafiar (RUC-5), ou `null`. */
  readonly drawFourChallenge: DrawFourChallenge | null;
  /** A última jogada; `null` enquanto o topo for a carta virada do monte no começo da mão. */
  readonly lastPlay: LastPlay | null;
  /** O efeito que um Eco jogado agora repetiria (o da carta do topo); `null` = nenhum. */
  readonly topEffect: UnoCardKind | null;
  /** Efeitos dos pacotes que ficam na mesa (seção 2.7); vazio sem pacotes. */
  readonly effects: readonly UnoEffect[];
  /** Apagão Solar: a tentativa errada que passou a vez para o jogador atual; `null` se não houve. */
  readonly miss: UnoMiss | null;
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
  | ({ readonly kind: 'handOver' } & UnoHandResult)
  | ({ readonly kind: 'gameOver' } & UnoHandResult);

/** Quem venceu a mão e quantos pontos somou. */
export interface UnoHandResult {
  readonly winnerId: PlayerId;
  readonly points: number;
  /**
   * Quem terminou a mão com o Cometa (Órbita) e deu pontos extras ao vencedor (já somados em
   * `points`); `null` se ninguém.
   */
  readonly cometHolderId: PlayerId | null;
}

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
