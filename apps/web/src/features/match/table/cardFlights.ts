import type { PlayerId, PlayerView } from '@cah/engine';
import { roundNumberOf } from '../matchView';

/**
 * Cartas "voando" do monte para a mão de alguém: só enfeite visual, deduzido comparando
 * a visão anterior com a nova (ninguém manda mensagem de "comprei carta").
 * - `white`: o jogador comprou cartas brancas (a mão cresceu);
 * - `black`: começou uma rodada e o Czar pegou a carta preta do monte.
 */
export type CardFlight =
  | { readonly kind: 'white'; readonly playerId: PlayerId; readonly count: number }
  | { readonly kind: 'black'; readonly playerId: PlayerId };

/**
 * O que voou entre `previous` e `next`. Sem visão anterior (a mesa acabou de aparecer), só
 * anima se for o comecinho da partida: todo mundo compra a mão inicial e o Czar pega a preta.
 */
export function flightsBetween(
  previous: PlayerView | null,
  next: PlayerView,
): readonly CardFlight[] {
  if (next.phase.kind !== 'playing') return [];
  const previousRound = previous ? roundNumberOf(previous.phase) : null;
  const isNewRound = previousRound !== next.phase.roundNumber;
  const { czarId } = next.phase;
  // Sem Czar ("Deus Está Morto"), ninguém pega a preta: ela só cai no centro da mesa.
  const black: CardFlight[] =
    isNewRound && czarId !== null ? [{ kind: 'black', playerId: czarId }] : [];
  return [...black, ...whiteDraws(previous, next)];
}

function whiteDraws(previous: PlayerView | null, next: PlayerView): CardFlight[] {
  const isOpening =
    previous === null &&
    next.phase.kind === 'playing' &&
    next.phase.roundNumber === 1 &&
    next.phase.submittedIds.length === 0;
  if (previous === null && !isOpening) return [];

  return next.players.flatMap((player): CardFlight[] => {
    const before = previous?.players.find((p) => p.id === player.id)?.handSize ?? 0;
    // Quem acabou de entrar no meio da partida recebe a mão de uma vez: não é uma "compra".
    const isNewcomer = previous !== null && !previous.players.some((p) => p.id === player.id);
    const count = player.handSize - before;
    return count > 0 && !isNewcomer ? [{ kind: 'white', playerId: player.id, count }] : [];
  });
}
