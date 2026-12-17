import { isSameFace, type UnoCard, type UnoCardId } from '../cards';
import { createUnoDeck } from '../packs';
import { findPlayer, isInHand, updatePlayer, type PlayerId } from '../players';
import { fail, ok, type UnoActionResult } from '../result';
import { hasHandInProgress, type UnoGameState } from '../state';

/**
 * Ferramenta de teste da sala de admin (não faz parte das regras): o jogador recebe uma carta
 * com a mesma face de `cardId`, como se a tivesse comprado. Vale qualquer cópia livre: primeiro
 * a do monte (de preferência a própria `cardId`), depois a do descarte, nunca o topo nem uma
 * carta na mão de alguém (a mesma carta não pode existir em dois lugares).
 */
export function grantCard(
  state: UnoGameState,
  playerId: PlayerId,
  cardId: UnoCardId,
): UnoActionResult {
  if (!hasHandInProgress(state)) return fail('wrong-phase');
  const player = findPlayer(state.players, playerId);
  if (!player || !isInHand(player)) return fail('player-not-found');
  const wanted = createUnoDeck(state.settings.packs).find((c) => c.id === cardId);
  if (!wanted) return fail('card-unavailable');

  const { drawPile, discardPile } = state.pile;
  const belowTop = discardPile.slice(0, -1);
  const card =
    drawPile.find((c) => c.id === cardId) ??
    drawPile.find((c) => isSameFace(c, wanted)) ??
    belowTop.find((c) => isSameFace(c, wanted));
  if (!card) return fail('card-unavailable');

  const isOther = (c: UnoCard) => c.id !== card.id;
  const { phase } = state;
  return ok({
    ...state,
    pile: {
      drawPile: drawPile.filter(isOther),
      discardPile: [...belowTop.filter(isOther), ...discardPile.slice(-1)],
    },
    // Como numa compra: quem recebe carta perde o "SUN!" que tinha avisado e não pode mais ser pego.
    players: updatePlayer(state.players, playerId, (p) => ({
      ...p,
      hand: [...p.hand, card],
      calledLastCard: false,
    })),
    phase:
      phase.kind === 'turn' && phase.lastCardRisk === playerId
        ? { ...phase, lastCardRisk: null }
        : phase,
  });
}
