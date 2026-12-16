import type { CardId, WhiteCard } from '../cards';
import { libraryOf } from '../decks';
import { findPlayer, updatePlayer, type PlayerId } from '../players';
import { fail, ok, type ActionResult } from '../result';
import type { GameState } from '../state';

/**
 * Ferramentas de teste da sala de admin: não fazem parte das regras do jogo. O anfitrião só
 * as aceita numa sala de testes (`devTools`); numa partida normal elas nunca chegam ao motor.
 */

/**
 * Coloca uma carta branca qualquer na mão do jogador, como se ele a tivesse comprado. A carta
 * sai do monte ou do descarte; se estiver na mão de alguém ou na mesa, é recusada
 * (`card-unavailable`), para a mesma carta nunca existir em dois lugares.
 */
export function grantCard(state: GameState, playerId: PlayerId, cardId: CardId): ActionResult {
  if (state.phase.kind === 'lobby') return fail('wrong-phase');
  if (!findPlayer(state.players, playerId)) return fail('player-not-found');
  const card = libraryOf(state.decks).white.find((c) => c.id === cardId);
  if (!card || isWhiteCardInPlay(state, cardId)) return fail('card-unavailable');

  const isOther = (c: WhiteCard) => c.id !== cardId;
  return ok({
    ...state,
    white: {
      drawPile: state.white.drawPile.filter(isOther),
      discardPile: state.white.discardPile.filter(isOther),
    },
    players: updatePlayer(state.players, playerId, (p) => ({ ...p, hand: [...p.hand, card] })),
  });
}

/** Põe uma carta preta no topo do monte: ela é a pergunta da próxima rodada. */
export function stackBlackCard(state: GameState, cardId: CardId): ActionResult {
  if (state.phase.kind === 'lobby') return fail('wrong-phase');
  const card = libraryOf(state.decks).black.find((c) => c.id === cardId);
  if (!card) return fail('card-unavailable');

  const isOther = (c: { readonly id: CardId }) => c.id !== cardId;
  return ok({
    ...state,
    black: {
      drawPile: [card, ...state.black.drawPile.filter(isOther)],
      discardPile: state.black.discardPile.filter(isOther),
    },
  });
}

/** A carta branca está na mão de alguém ou entre as respostas da rodada? */
function isWhiteCardInPlay(state: GameState, cardId: CardId): boolean {
  const inHands = state.players.some((p) => p.hand.some((c) => c.id === cardId));
  const { phase } = state;
  if (phase.kind === 'lobby' || phase.kind === 'waitingForPlayers') return inHands;
  const onTable = phase.round.submissions.some((s) => s.cards.some((c) => c.id === cardId));
  return inHands || onTable;
}
