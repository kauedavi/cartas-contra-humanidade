import type { UnoCardId } from '../cards';
import type { PlayerId } from '../players';
import { fail, ok, type UnoActionResult } from '../result';
import type { ActionContext, UnoGameState } from '../state';
import { preparePlay, type PlayChoices } from './prepare';
import { missBlackout, resolvePlay } from './resolve';

export type { PlayChoices } from './prepare';

/**
 * Descarta uma carta da mão (RU-04, RU-05) e aplica o efeito dela (RU-07). Com o Corte
 * (RUC-3), quem tem uma carta idêntica à do topo pode jogar fora da vez. Com o Espelho e a
 * Sequência, outras cartas vão junto e os efeitos se somam. Durante o Apagão Solar, a carta
 * que não combina com a cor escondida não é recusada: vira uma tentativa errada.
 */
export function playCard(
  state: UnoGameState,
  playerId: PlayerId,
  cardId: UnoCardId,
  choices: PlayChoices,
  ctx: ActionContext,
): UnoActionResult {
  const prepared = preparePlay(state, playerId, cardId, choices);
  if (typeof prepared === 'string') return fail(prepared);
  if (prepared.kind === 'miss') return ok(missBlackout(state, prepared, ctx));
  return ok(resolvePlay(state, prepared, ctx));
}
