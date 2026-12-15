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

/** Ação automática da partida (estouro de prazo, próxima rodada) e quando dispará-la. */
export interface TimerPlan<Action> {
  /** Identifica o temporizador: se não mudou, o agendado continua valendo. */
  readonly key: string;
  readonly at: number;
  readonly action: Action;
}

/** Folga para o temporizador nunca disparar antes do prazo do motor. */
const TIMER_MARGIN_MS = 25;

/**
 * Agenda as ações automáticas da partida (estouro de prazo, próxima rodada...).
 * O que agendar vem de `planFor` (o adaptador do jogo). Chame `sync` sempre que o estado mudar.
 */
export function createPhaseTimers<State, Action>(
  fire: (action: Action) => void,
  planFor: (state: State) => TimerPlan<Action> | null,
  now: () => number,
) {
  let scheduledKey: string | null = null;
  let handle: ReturnType<typeof setTimeout> | undefined;

  return {
    sync(state: State): void {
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
