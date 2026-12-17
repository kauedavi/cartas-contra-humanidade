import {
  CHALLENGE_FAIL_PENALTY,
  LAST_CARD_PENALTY,
  ROTATE_HANDS_VALUE,
  SWAP_HANDS_VALUE,
  drawAmount,
  type UnoCard,
  type UnoCardKind,
} from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { VISIBLE_DISCARDS, topCardOf } from './unoTableLayout';

/**
 * O que aconteceu na mesa entre uma visão e a seguinte, deduzido comparando as duas
 * (ninguém manda mensagem de "joguei" ou "comprei"). Só serve para enfeitar a cena 3D:
 * as regras e o estado de verdade continuam com o anfitrião.
 */

/** Uma carta do descarte e quem a jogou (`null` = a carta virada do monte no começo da mão). */
export interface DiscardEntry {
  readonly card: UnoCard;
  readonly playedBy: string | null;
}

/**
 * Descarte visível depois da visão `next`, com a carta mais nova no fim.
 * A visão só mostra o topo e a última jogada (que pode ter várias cartas, com o Espelho e a
 * Sequência): as de baixo vêm da memória das visões anteriores.
 */
export function nextDiscard(
  history: readonly DiscardEntry[],
  previous: UnoView | null,
  next: UnoView,
): readonly DiscardEntry[] {
  const top = topCardOf(next);
  if (!top) return [];
  const isNewHand = previous?.handNumber !== next.handNumber;
  if (!previous || isNewHand || history.length === 0) return [{ card: top, playedBy: null }];
  if (history.at(-1)?.card.id === top.id) return history;
  const seen = new Set(history.map((entry) => entry.card.id));
  const played = playedEntries(previous, next, top).filter((entry) => !seen.has(entry.card.id));
  return [...history, ...played].slice(-VISIBLE_DISCARDS);
}

/** As cartas que entraram no descarte: a última jogada inteira ou, sem ela, só o topo. */
function playedEntries(previous: UnoView, next: UnoView, top: UnoCard): readonly DiscardEntry[] {
  const lastPlay = next.phase.kind === 'turn' ? next.phase.lastPlay : null;
  if (lastPlay?.cards.at(-1)?.id === top.id) {
    return lastPlay.cards.map((card) => ({ card, playedBy: lastPlay.playedBy }));
  }
  // Fim de mão: a visão não traz a jogada; quem jogou foi quem estava na vez.
  const playedBy = previous.phase.kind === 'turn' ? previous.phase.currentId : null;
  return [{ card: top, playedBy }];
}

/** Cartas voando do monte para a mão de alguém. */
export interface DrawFlight {
  readonly playerId: string;
  readonly count: number;
}

/**
 * Quem comprou cartas entre `previous` e `next` (a mão cresceu). No começo de uma mão, todos
 * recebem a mão inicial; sem visão anterior (a mesa acabou de aparecer), nada voa.
 */
export function drawFlightsBetween(previous: UnoView | null, next: UnoView): readonly DrawFlight[] {
  if (!previous || next.phase.kind !== 'turn') return [];
  const isNewHand = previous.handNumber !== next.handNumber;
  // Um 7 ou um 0 com a regra 7 e 0, um Assalto ou um Presente mexem nas mãos: ninguém comprou.
  if (!isNewHand && wasHandExchange(previous, next)) return [];
  return next.players.flatMap((player): DrawFlight[] => {
    const before = previous.players.find((p) => p.id === player.id);
    // Quem acabou de entrar recebe a mão de uma vez: não é uma "compra".
    if (!before) return [];
    const count = isNewHand ? player.handSize : player.handSize - before.handSize;
    return count > 0 ? [{ playerId: player.id, count }] : [];
  });
}

/** Balão de grito em cima do boneco ("SUN!" ao avisar, "+2" ao ser pego). */
export interface Shout {
  readonly playerId: string;
  readonly text: string;
}

export const SUN_SHOUT = 'SUN! ☀';
export const CAUGHT_SHOUT = `Esqueci! +${LAST_CARD_PENALTY}`;
/** Desafio do +4: quem jogou um +4 (ou +10) ilegal foi pego no blefe e compra o valor dele. */
export const bluffShout = (count: number) => `Blefei! +${count}`;
/** Desafio do +4: quem desafiou um +4 legal paga mais caro. */
export const challengeFailedShout = (count: number) => `Desafiei errado! +${count}`;

/** Quem gritou "SUN!", foi pego sem avisar ou perdeu um desafio do +4 entre as duas visões. */
export function shoutsBetween(previous: UnoView | null, next: UnoView): readonly Shout[] {
  if (!previous || previous.handNumber !== next.handNumber) return [];
  return [...lastCardShouts(previous, next), ...challengeShouts(previous, next)];
}

function lastCardShouts(previous: UnoView, next: UnoView): readonly Shout[] {
  const risk = previous.phase.kind === 'turn' ? previous.phase.lastCardRisk : null;
  return next.players.flatMap((player): Shout[] => {
    const before = previous.players.find((p) => p.id === player.id);
    if (!before) return [];
    if (player.calledLastCard && !before.calledLastCard) {
      return [{ playerId: player.id, text: SUN_SHOUT }];
    }
    const wasCaught = risk === player.id && player.handSize === before.handSize + LAST_CARD_PENALTY;
    return wasCaught ? [{ playerId: player.id, text: CAUGHT_SHOUT }] : [];
  });
}

/**
 * Resultado de um desafio do +4 (RUC-5): só a mão de quem perdeu cresce, e na conta exata
 * (pagar o +4 sem desafiar faz o alvo comprar só o acúmulo).
 */
function challengeShouts(previous: UnoView, next: UnoView): readonly Shout[] {
  const before = previous.phase;
  if (before.kind !== 'turn' || before.drawFourBy === null) return [];
  const grew = (playerId: string) => {
    const was = previous.players.find((p) => p.id === playerId)?.handSize ?? 0;
    const is = next.players.find((p) => p.id === playerId)?.handSize ?? 0;
    return is - was;
  };
  const bluffCost = drawAmount(before.topCard);
  if (grew(before.drawFourBy) === bluffCost) {
    return [{ playerId: before.drawFourBy, text: bluffShout(bluffCost) }];
  }
  const cost = before.drawPenalty + CHALLENGE_FAIL_PENALTY;
  return grew(before.currentId) === cost
    ? [{ playerId: before.currentId, text: challengeFailedShout(cost) }]
    : [];
}

/** Cartas de pacote que passam cartas de uma mão para outra (sem comprar do monte). */
const HAND_MOVING_KINDS: ReadonlySet<UnoCardKind> = new Set(['heist', 'gift', 'blackHole']);

/**
 * As mãos mudaram de dono ou trocaram cartas entre si? O topo virou um 7 ou um 0 com a regra
 * 7 e 0 ligada, um Assalto, um Presente de Grego ou um Buraco Negro.
 */
function wasHandExchange(previous: UnoView, next: UnoView): boolean {
  const top = topCardOf(next);
  if (!top || top.id === topCardOf(previous)?.id) return false;
  if (HAND_MOVING_KINDS.has(top.kind)) return true;
  if (!next.settings.houseRules.sevenZero) return false;
  return (
    top.kind === 'number' && (top.value === SWAP_HANDS_VALUE || top.value === ROTATE_HANDS_VALUE)
  );
}
