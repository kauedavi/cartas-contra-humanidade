import { drawCards, type Pile, type RandomSource } from '@cah/game-kit';
import type { UnoCard } from '../cards';
import { canPlayCard, type PlayContext } from '../playable';
import { updatePlayer, type PlayerId } from '../players';
import type { UnoGameState } from '../state';

/** Estado depois de uma compra e as cartas que saíram (podem ser menos que o pedido). */
export interface Drawn {
  readonly state: UnoGameState;
  readonly cards: readonly UnoCard[];
}

/**
 * Compra do monte sem tocar na carta do topo do descarte (RU-10): quando o monte acaba,
 * só o resto do descarte é reembaralhado. Sem cartas nem assim, devolve o que houver.
 */
export function drawKeepingTop(
  pile: Pile<UnoCard>,
  count: number,
  random: RandomSource,
): { readonly pile: Pile<UnoCard>; readonly cards: readonly UnoCard[] } {
  const top = pile.discardPile.at(-1);
  if (top === undefined) return drawCards(pile, count, random);

  const drawn = drawCards(
    { drawPile: pile.drawPile, discardPile: pile.discardPile.slice(0, -1) },
    count,
    random,
  );
  return {
    cards: drawn.cards,
    pile: { drawPile: drawn.pile.drawPile, discardPile: [...drawn.pile.discardPile, top] },
  };
}

/** O jogador compra `count` cartas. Quem compra perde o aviso de "SUN!" que tinha dado. */
export function giveCards(
  state: UnoGameState,
  playerId: PlayerId,
  count: number,
  random: RandomSource,
): Drawn {
  const { pile, cards } = drawKeepingTop(state.pile, count, random);
  if (cards.length === 0) return { state, cards };

  const players = updatePlayer(state.players, playerId, (player) => ({
    ...player,
    hand: [...player.hand, ...cards],
    calledLastCard: false,
  }));
  return { state: { ...state, pile, players }, cards };
}

/**
 * RUC-2: compra uma a uma até sair uma carta que dá para jogar (ou as cartas acabarem). Vale a
 * regra de descarte de `context`: com a Trava de Cor, só para numa carta da cor travada.
 */
export function drawUntilPlayable(
  state: UnoGameState,
  playerId: PlayerId,
  context: PlayContext,
  random: RandomSource,
): Drawn {
  const cards: UnoCard[] = [];
  let current = state;
  let last: UnoCard | undefined;

  do {
    const drawn = giveCards(current, playerId, 1, random);
    last = drawn.cards[0];
    if (last) {
      current = drawn.state;
      cards.push(last);
    }
  } while (last !== undefined && !canPlayCard(last, context));

  return { state: current, cards };
}
