import { findEffect, type UnoEffect } from './effects';
import { stackRuleOf, type PlayContext } from './playable';
import type { PlayerId } from './players';
import { topCard, type UnoGameState, type UnoTurn } from './state';
import type { UnoPlayerView } from './views';

type TableRules = Pick<PlayContext, 'lockedColor' | 'isGravity' | 'risingColor' | 'isFullMoon'>;

/** Os efeitos da mesa que mudam a regra de descarte para `playerId`. */
function tableRules(effects: readonly UnoEffect[], playerId: PlayerId): TableRules {
  return {
    lockedColor: findEffect(effects, 'colorLock', playerId)?.color ?? null,
    isGravity: findEffect(effects, 'gravity') !== undefined,
    risingColor: findEffect(effects, 'risingSun')?.color ?? null,
    isFullMoon: findEffect(effects, 'fullMoon') !== undefined,
  };
}

/** A regra de descarte da vez `turn` para `playerId` (no motor, com a cor verdadeira). */
export function playContextOf(state: UnoGameState, turn: UnoTurn, playerId: PlayerId): PlayContext {
  return {
    top: topCard(state),
    color: turn.color,
    drawPenalty: turn.drawPenalty,
    penaltyFloor: turn.penaltyFloor,
    stack: stackRuleOf(state.settings.houseRules),
    ...tableRules(turn.effects, playerId),
  };
}

/**
 * A regra de descarte vista por quem recebeu a visão (interface e bots). Durante o Apagão
 * Solar a cor vem `null` para quem não a escolheu. `null` fora de uma vez.
 */
export function playContextOfView(view: UnoPlayerView): PlayContext | null {
  const { phase } = view;
  if (phase.kind !== 'turn') return null;
  return {
    top: phase.topCard,
    color: phase.color,
    drawPenalty: phase.drawPenalty,
    penaltyFloor: phase.penaltyFloor,
    stack: stackRuleOf(view.settings.houseRules),
    ...tableRules(phase.effects, view.playerId),
  };
}
