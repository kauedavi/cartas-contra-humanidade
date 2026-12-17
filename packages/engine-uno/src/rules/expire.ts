import { fail, ok, type UnoActionResult } from '../result';
import type { ActionContext, UnoGameState } from '../state';

/**
 * O anfitrião avisa que acabou o tempo de um efeito (o Telescópio, seção 2.7.2). O motor
 * confere o horário: sem nada vencido, recusa.
 */
export function expireEffects(state: UnoGameState, ctx: ActionContext): UnoActionResult {
  const { phase } = state;
  if (phase.kind !== 'turn') return fail('wrong-phase');
  const effects = phase.effects.filter(
    (effect) => effect.kind !== 'peek' || effect.until > ctx.now,
  );
  if (effects.length === phase.effects.length) return fail('deadline-not-reached');
  return ok({ ...state, phase: { ...phase, effects } });
}

/** Quando acaba o próximo efeito com tempo (Telescópio); `null` se não há nenhum. */
export function nextEffectExpiry(state: UnoGameState): number | null {
  const { phase } = state;
  if (phase.kind !== 'turn') return null;
  const times = phase.effects.flatMap((effect) => (effect.kind === 'peek' ? [effect.until] : []));
  return times.length === 0 ? null : Math.min(...times);
}
