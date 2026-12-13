import {
  BLANK,
  type PlayerId,
  type PlayerView,
  type PublicPlayer,
  type WhiteCard,
} from '@cah/engine';
import {
  TABLE_HEIGHT,
  pointOnCircle,
  seatAngle,
  tableRadiusFor,
  type CardColor,
  type Vec3,
} from '@/scene/lite';
import { nameOf } from '../matchView';
import { BLACK_DRAW_S, seatHandsPoint } from './tablePoints';

/**
 * Onde cada coisa fica na mesa 3D, calculado a partir da visão do jogador.
 * Cada jogador monta a própria mesa: as respostas ficam sempre viradas para quem está olhando.
 */

export interface SeatModel {
  readonly player: PublicPlayer;
  /** Ângulo do lugar na mesa; o jogador local fica no ângulo 0. */
  readonly angle: number;
  /** Posição do jogador na lista (define a cor do boneco enquanto a skin não chega). */
  readonly index: number;
  readonly isMe: boolean;
}

/** O que a mesa precisa fazer quando alguém clica numa carta. */
export type CardAction =
  { readonly kind: 'reveal' } | { readonly kind: 'choose'; readonly answerIndex: number };

export interface TableCardModel {
  /** Chave estável: a mesma carta mantém a chave e desliza para a nova posição. */
  readonly key: string;
  readonly color: CardColor;
  readonly text: string;
  readonly footer?: string;
  readonly position: Vec3;
  readonly rotationY: number;
  readonly width: number;
  readonly isFaceUp: boolean;
  readonly isHighlighted: boolean;
  readonly stackSize: number;
  /** De onde a carta sai ao aparecer (ex.: a mão de quem jogou); sem isso, cai do alto. */
  readonly from?: Vec3;
  /** Espera antes de aparecer, em segundos (ex.: a preta espera o Czar pegá-la do monte). */
  readonly delayS?: number;
  /** Ação ao clicar; `null` = a carta não é clicável. */
  readonly action: CardAction | null;
}

const BLACK_CARD_WIDTH = 0.5;
const ANSWER_WIDTH = 0.36;
const PLAYED_CARD_WIDTH = 0.3;
const ANSWERS_PER_ROW = 5;
/** Espaço entre as respostas, em proporção da largura da carta. */
const ANSWER_SPACING = 1.2;
/** Quão perto do jogador as cartas jogadas ficam, em proporção do raio da mesa. */
const PLAYED_CARD_DISTANCE = 0.62;
/** Para onde a carta preta vai durante o julgamento (o centro fica para as respostas). */
const BLACK_CARD_BACK_DISTANCE = 0.45;
/** Linhas das respostas, em proporção do raio (positivo = mais perto de quem olha). */
const SINGLE_ROW = [0.3] as const;
const DOUBLE_ROW = [0.15, 0.58] as const;

/** Lugares da mesa, na ordem dos jogadores, com o jogador local na frente. */
export function seatsOf(view: PlayerView): readonly SeatModel[] {
  const myIndex = myIndexOf(view);
  return view.players.map((player, index) => ({
    player,
    angle: seatAngle(index, view.players.length, myIndex),
    index,
    isMe: player.id === view.playerId,
  }));
}

/**
 * Giro da sala em volta da mesa. Cada jogador monta a mesa com ele mesmo no ângulo 0; girando
 * a sala junto, os lugares e a sala ficam na mesma posição uns em relação aos outros em todos
 * os PCs (o pufe fica atrás da mesma pessoa para todo mundo). A sala "segue" o primeiro lugar.
 */
export function roomRotationOf(view: PlayerView): number {
  return seatAngle(0, view.players.length, myIndexOf(view));
}

function myIndexOf(view: PlayerView): number {
  return Math.max(
    0,
    view.players.findIndex((player) => player.id === view.playerId),
  );
}

/** Raio da mesa para esta partida. */
export function tableRadiusOf(view: PlayerView): number {
  return tableRadiusFor(view.players.length);
}

/** A carta preta mostra a lacuna como um traço mais longo, mais fácil de enxergar de longe. */
function blackCardText(text: string): string {
  return text.split(BLANK).join('______');
}

/** Texto de uma resposta; com várias cartas, numera na ordem de leitura. */
export function answerText(cards: readonly WhiteCard[]): string {
  if (cards.length === 1) return cards[0]?.text ?? '';
  return cards.map((card, index) => `${index + 1}) ${card.text}`).join('\n');
}

/**
 * Posições das respostas na mesa, em uma ou duas linhas de até cinco,
 * entre a carta preta e o jogador local.
 */
export function answerPositions(count: number, radius: number): readonly Vec3[] {
  const rows = count > ANSWERS_PER_ROW ? DOUBLE_ROW : SINGLE_ROW;
  const perRow = Math.ceil(count / rows.length);
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / perRow);
    const column = index % perRow;
    const inThisRow = Math.min(perRow, count - row * perRow);
    const x = (column - (inThisRow - 1) / 2) * ANSWER_WIDTH * ANSWER_SPACING;
    return [x, TABLE_HEIGHT, (rows[row] ?? 0) * radius];
  });
}

/**
 * Cartas na mesa conforme a fase:
 * - jogando: a carta preta no centro e uma pilha virada na frente de quem já jogou;
 * - julgando: a carta preta vai para o fundo e as respostas ficam na frente, viradas até o Czar revelar;
 * - resultado: as respostas abertas com o nome do autor, e a vencedora em destaque.
 * `chosenAnswer` é a resposta que o Czar marcou (antes de confirmar).
 */
export function tableCardsOf(
  view: PlayerView,
  chosenAnswer: number | null,
): readonly TableCardModel[] {
  const { phase } = view;
  const radius = tableRadiusOf(view);

  switch (phase.kind) {
    case 'lobby':
    case 'waitingForPlayers':
      return [];
    case 'playing': {
      const seats = seatsOf(view);
      const played = phase.submittedIds.flatMap((playerId) => {
        const seat = seats.find((s) => s.player.id === playerId);
        return seat
          ? [playedPile(phase.roundNumber, playerId, seat.angle, radius, phase.blackCard.pick)]
          : [];
      });
      // O Czar pega a preta do monte e a põe no centro: a carta sai da mão dele.
      const czarSeat = seats.find((seat) => seat.player.id === phase.czarId);
      const black: TableCardModel = {
        ...blackCardModel(phase.roundNumber, phase.blackCard, [0, TABLE_HEIGHT, 0]),
        ...(czarSeat && { from: seatHandsPoint(czarSeat.angle, radius), delayS: BLACK_DRAW_S }),
      };
      return [black, ...played];
    }
    case 'judging': {
      const positions = answerPositions(phase.answers.length, radius);
      const answers = phase.answers.map((answer, index): TableCardModel => {
        const { canReveal, canChoose } = judgingPermissions(view, phase, index);
        const marked = phase.yourVote ?? chosenAnswer;
        return {
          key: answerKey(phase.roundNumber, index),
          color: 'white',
          text: answer ? answerText(answer.cards) : '',
          ...(index === phase.yourAnswerIndex &&
            phase.czarId === null && { footer: 'Sua resposta' }),
          position: positions[index] ?? [0, TABLE_HEIGHT, 0],
          rotationY: 0,
          width: ANSWER_WIDTH,
          isFaceUp: answer !== null,
          isHighlighted: marked === index,
          stackSize: phase.blackCard.pick,
          action: canReveal
            ? { kind: 'reveal' }
            : canChoose
              ? { kind: 'choose', answerIndex: index }
              : null,
        };
      });
      return [blackCardModel(phase.roundNumber, phase.blackCard, backOfTable(radius)), ...answers];
    }
    case 'roundOver':
    case 'gameOver': {
      const { result } = phase;
      const positions = answerPositions(result.answers.length, radius);
      const answers = result.answers.map((answer, index): TableCardModel => ({
        key: answerKey(result.roundNumber, index),
        color: 'white',
        text: answerText(answer.cards),
        footer: nameOf(view.players, answer.playerId),
        position: positions[index] ?? [0, TABLE_HEIGHT, 0],
        rotationY: 0,
        width: ANSWER_WIDTH,
        isFaceUp: true,
        isHighlighted: answer.playerId === result.winnerId,
        stackSize: result.blackCard.pick,
        action: null,
      }));
      return [
        blackCardModel(result.roundNumber, result.blackCard, backOfTable(radius)),
        ...answers,
      ];
    }
  }
}

/**
 * O que o jogador local pode fazer com a resposta `index`: o Czar revela e escolhe;
 * no "Deus Está Morto", quem vota escolhe qualquer uma menos a própria.
 */
function judgingPermissions(
  view: PlayerView,
  phase: Extract<PlayerView['phase'], { kind: 'judging' }>,
  index: number,
): { readonly canReveal: boolean; readonly canChoose: boolean } {
  const isRevealed = index < phase.revealedCount;
  if (phase.czarId === null) {
    const canVote = phase.canVote && phase.yourVote === null;
    return { canReveal: false, canChoose: canVote && index !== phase.yourAnswerIndex };
  }
  const isCzar = phase.czarId === view.playerId;
  const allRevealed = phase.revealedCount === phase.answers.length;
  return {
    canReveal: isCzar && !isRevealed && index === phase.revealedCount,
    canChoose: isCzar && isRevealed && allRevealed,
  };
}

function answerKey(round: number, index: number): string {
  return `resposta-${round}-${index}`;
}

function backOfTable(radius: number): Vec3 {
  return [0, TABLE_HEIGHT, -radius * BLACK_CARD_BACK_DISTANCE];
}

function blackCardModel(
  round: number,
  blackCard: { readonly text: string; readonly pick: number },
  position: Vec3,
): TableCardModel {
  return {
    key: `preta-${round}`,
    color: 'black',
    text: blackCardText(blackCard.text),
    footer: blackCard.pick > 1 ? `Escolha ${blackCard.pick}` : undefined,
    position,
    rotationY: 0,
    width: BLACK_CARD_WIDTH,
    isFaceUp: true,
    isHighlighted: false,
    stackSize: 1,
    action: null,
  };
}

function playedPile(
  round: number,
  playerId: PlayerId,
  angle: number,
  radius: number,
  pick: number,
): TableCardModel {
  return {
    key: `jogada-${round}-${playerId}`,
    color: 'white',
    text: '',
    position: pointOnCircle(angle, radius * PLAYED_CARD_DISTANCE, TABLE_HEIGHT),
    from: seatHandsPoint(angle, radius),
    rotationY: angle,
    width: PLAYED_CARD_WIDTH,
    isFaceUp: false,
    isHighlighted: false,
    stackSize: pick,
    action: null,
  };
}
