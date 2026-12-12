import type { ExpressionId } from '@cah/customization';
import type { PlayerId, PlayerView } from '@cah/engine';

/** As expressões dos peões mudam sozinhas com os eventos da partida (RP-04). */

/** Reações de quem perdeu a rodada: variam entre os jogadores e a cada rodada. */
const LOSER_REACTIONS: readonly ExpressionId[] = ['sad', 'angry', 'shocked', 'disgusted'];

/**
 * Expressão automática do jogador conforme a fase da partida.
 * `fallback` é a expressão padrão que ele escolheu no editor.
 */
export function pawnExpression(
  view: PlayerView,
  playerId: PlayerId,
  fallback: ExpressionId,
): ExpressionId {
  const index = view.players.findIndex((player) => player.id === playerId);
  if (view.players[index]?.connected === false) return 'sleepy';

  const { phase } = view;
  switch (phase.kind) {
    case 'lobby':
    case 'waitingForPlayers':
      return fallback;
    case 'playing':
      if (phase.czarId === playerId) return 'bored';
      return phase.submittedIds.includes(playerId) ? 'smug' : fallback;
    case 'judging':
      return phase.czarId === playerId ? 'suspicious' : fallback;
    case 'roundOver': {
      const { result } = phase;
      if (result.winnerId === playerId) return 'laughing';
      if (result.czarId === playerId) return 'smug';
      const reaction = LOSER_REACTIONS[(result.roundNumber + index) % LOSER_REACTIONS.length];
      return reaction ?? fallback;
    }
    case 'gameOver':
      return phase.result.winnerId === playerId ? 'starstruck' : 'crying';
  }
}
