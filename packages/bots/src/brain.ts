import type { RandomSource } from '@cah/game-kit';
import type { GameView, PlayerIntent } from '@cah/protocol';
import { chooseCahMove } from './cahBrain';
import { chooseUnoMove, fallbackUnoMove } from './unoBrain';

/** A próxima jogada do bot no jogo que a sala estiver rodando (`null` = nada a fazer). */
export function chooseMove(view: GameView, random: RandomSource): PlayerIntent | null {
  return view.game === 'cah' ? chooseCahMove(view, random) : chooseUnoMove(view, random);
}

/** Jogada segura depois de uma recusa do anfitrião, para o bot não travar a mesa. */
export function fallbackMove(view: GameView): PlayerIntent | null {
  return view.game === 'uno' ? fallbackUnoMove(view) : null;
}
