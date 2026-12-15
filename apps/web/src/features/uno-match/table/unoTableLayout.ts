import type { UnoCard, UnoPublicPlayer } from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { TABLE_HEIGHT, seatAngle, tableRadiusFor, type Vec3 } from '@/scene/lite';

/**
 * Onde cada coisa fica na mesa 3D do SUN, calculado a partir da visão do jogador.
 * Cada jogador monta a própria mesa com ele mesmo na frente (ângulo 0).
 *
 * Os lugares vão no sentido horário visto de cima (o ângulo diminui de um jogador para o
 * próximo): assim o "sentido horário" do jogo é o mesmo que se vê na mesa, e o próximo
 * jogador fica à sua esquerda, como numa roda de cartas de verdade.
 */

export interface UnoSeat {
  readonly player: UnoPublicPlayer;
  /** Ângulo do lugar na mesa; o jogador local fica no ângulo 0. */
  readonly angle: number;
  /** Posição do jogador na lista (define a cor do boneco enquanto a skin não chega). */
  readonly index: number;
  readonly isMe: boolean;
}

/** Monte de compra à direita de quem olha, descarte no centro. */
export const DECK_POINT: Vec3 = [0.32, TABLE_HEIGHT, -0.05];
export const DISCARD_POINT: Vec3 = [-0.06, TABLE_HEIGHT, 0];
/** Selo da cor atual, flutuando baixo, à esquerda do descarte (sem tapar os bonecos). */
export const COLOR_BADGE_POINT: Vec3 = [-0.38, TABLE_HEIGHT + 0.13, 0.02];
/** Largura das cartas do SUN na mesa. */
export const TABLE_CARD_WIDTH = 0.2;
/** O monte do SUN é um pouco menor que o do CAH (as cartas são as mesmas 5:7). */
export const DECK_SCALE = TABLE_CARD_WIDTH / 0.22;
/** Monte "cheio" (para a altura do bolo): o baralho menos as mãos iniciais de 4 jogadores. */
const FULL_DECK = 80;

/** Quantas cartas do descarte aparecem (as de baixo somem: só dão volume). */
export const VISIBLE_DISCARDS = 6;
const DISCARD_SPREAD = 0.025;
const DISCARD_MAX_TURN = 0.45;
const CARD_THICKNESS = 0.0025;

function myIndexOf(view: UnoView): number {
  return Math.max(
    0,
    view.players.findIndex((player) => player.id === view.playerId),
  );
}

/** Ângulo do lugar `index`: sentido horário visto de cima, com o jogador local na frente. */
function unoSeatAngle(index: number, view: UnoView): number {
  return -seatAngle(index, view.players.length, myIndexOf(view));
}

/** Lugares da mesa, na ordem dos jogadores, com o jogador local na frente. */
export function unoSeatsOf(view: UnoView): readonly UnoSeat[] {
  return view.players.map((player, index) => ({
    player,
    angle: unoSeatAngle(index, view),
    index,
    isMe: player.id === view.playerId,
  }));
}

/** Giro da sala: segue o primeiro lugar, para a sala ficar no mesmo lugar em todos os PCs. */
export function unoRoomRotationOf(view: UnoView): number {
  return unoSeatAngle(0, view);
}

export function unoTableRadiusOf(view: UnoView): number {
  return tableRadiusFor(view.players.length);
}

/** Quão cheio está o monte de compra (0 a 1), para a altura do bolo. */
export function deckFill(drawPileSize: number): number {
  return Math.min(1, drawPileSize / FULL_DECK);
}

/** A carta do topo do descarte (durante a vez e no fim da mão), ou `null`. */
export function topCardOf(view: UnoView): UnoCard | null {
  switch (view.phase.kind) {
    case 'turn':
    case 'handOver':
    case 'gameOver':
      return view.phase.topCard;
    case 'lobby':
    case 'waitingForPlayers':
      return null;
  }
}

/** Número de 0 a 1 tirado do id da carta: a mesma carta cai sempre do mesmo jeito. */
function jitterOf(cardId: string, salt: number): number {
  let hash = 2166136261 ^ salt;
  for (const char of cardId) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return (hash >>> 0) / 4294967296;
}

/**
 * Onde a carta `depth` do descarte fica (0 = topo): levemente girada e deslocada, para a pilha
 * ter volume (RUV-4). O giro vem do id da carta, então não muda quando chegam outras.
 */
export function discardPose(
  cardId: string,
  depth: number,
): { readonly position: Vec3; readonly rotationY: number } {
  const [x, y, z] = DISCARD_POINT;
  return {
    position: [
      x + (jitterOf(cardId, 1) - 0.5) * 2 * DISCARD_SPREAD,
      y + (VISIBLE_DISCARDS - depth) * CARD_THICKNESS,
      z + (jitterOf(cardId, 2) - 0.5) * 2 * DISCARD_SPREAD,
    ],
    rotationY: (jitterOf(cardId, 3) - 0.5) * 2 * DISCARD_MAX_TURN,
  };
}
