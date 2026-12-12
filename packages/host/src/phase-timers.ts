import type { GameAction, GameState } from '@cah/engine';

export interface HostTiming {
  /** Quanto tempo o resultado da rodada fica na tela antes da próxima começar. */
  readonly roundResultMs: number;
  /** No lobby, quem cai é removido se não voltar nesse tempo. */
  readonly lobbyGraceMs: number;
}

export const DEFAULT_TIMING: HostTiming = {
  roundResultMs: 7_000,
  lobbyGraceMs: 30_000,
};

/** Folga para o temporizador nunca disparar antes do prazo do motor. */
const TIMER_MARGIN_MS = 25;

interface TimerPlan {
  /** Identifica o temporizador: se não mudou, o agendado continua valendo. */
  readonly key: string;
  readonly at: number;
  readonly action: GameAction;
}

/**
 * Agenda as ações automáticas da partida: estouro de prazo (`timeout`) e
 * início da próxima rodada depois do resultado (`startNextRound`).
 * Chame `sync` sempre que o estado mudar.
 */
export function createPhaseTimers(
  fire: (action: GameAction) => void,
  timing: HostTiming,
  now: () => number,
) {
  let scheduledKey: string | null = null;
  let handle: ReturnType<typeof setTimeout> | undefined;

  function planFor(state: GameState): TimerPlan | null {
    const { phase } = state;
    if ((phase.kind === 'playing' || phase.kind === 'judging') && phase.deadline !== null) {
      return {
        key: `${phase.kind}:${phase.round.number}:${phase.deadline}`,
        at: phase.deadline,
        action: { type: 'timeout' },
      };
    }
    if (phase.kind === 'roundOver') {
      return {
        key: `roundOver:${phase.round.number}`,
        at: now() + timing.roundResultMs,
        action: { type: 'startNextRound' },
      };
    }
    return null;
  }

  return {
    sync(state: GameState): void {
      const plan = planFor(state);
      const key = plan?.key ?? null;
      if (key === scheduledKey) return;

      clearTimeout(handle);
      scheduledKey = key;
      if (!plan) return;
      handle = setTimeout(
        () => {
          scheduledKey = null;
          fire(plan.action);
        },
        Math.max(0, plan.at - now()) + TIMER_MARGIN_MS,
      );
    },
    dispose(): void {
      clearTimeout(handle);
      scheduledKey = null;
    },
  };
}
