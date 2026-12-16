import type { RandomSource } from '@cah/game-kit';
import type { GameSession, GameView, PlayerIntent } from '@cah/protocol';
import { chooseMove, fallbackMove } from './brain';

export interface BotOptions {
  /** A sessão do bot: um jogador como outro qualquer, conectado ao anfitrião. */
  readonly session: GameSession;
  /** Quanto o bot "pensa" antes de cada jogada, em ms; `null` = bot pausado. */
  readonly thinkingTime: () => number | null;
  readonly random?: RandomSource;
}

export interface Bot {
  /** Volta a olhar a mesa (ex.: depois de mudar a velocidade ou de tirar a pausa). */
  wake(): void;
  /** Para de jogar (não sai da sala: isso é com a sessão). */
  dispose(): void;
}

/**
 * Liga um "cérebro" a uma sessão de jogador. A cada mudança na mesa, se houver algo a fazer,
 * o bot espera o tempo de pensar e então decide de novo, pela mesa daquele momento, e envia
 * a jogada. Ele só manda intenções: quem decide se vale é o anfitrião, como para qualquer um.
 */
export function createBot({ session, thinkingTime, random = Math.random }: BotOptions): Bot {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let lastView: GameView | null = null;
  /** Enviou uma jogada e ainda não viu a mesa mudar (se for recusada, tenta a jogada segura). */
  let isAwaitingResult = false;
  let isDisposed = false;

  function currentView(): GameView | null {
    const snapshot = session.getSnapshot();
    return snapshot.status === 'connected' ? snapshot.view : null;
  }

  function schedule(decide: (view: GameView) => PlayerIntent | null): void {
    const view = currentView();
    const delay = thinkingTime();
    if (isDisposed || timer !== null || !view || delay === null || !decide(view)) return;
    timer = setTimeout(() => {
      timer = null;
      const latest = currentView();
      const move = latest && thinkingTime() !== null ? decide(latest) : null;
      if (!move) return;
      isAwaitingResult = true;
      session.send(move);
    }, delay);
  }

  function handleChange(): void {
    const { view, lastError } = session.getSnapshot();
    if (view !== lastView) {
      lastView = view;
      isAwaitingResult = false;
      schedule((v) => chooseMove(v, random));
      return;
    }
    if (isAwaitingResult && lastError !== null) {
      isAwaitingResult = false;
      schedule(fallbackMove);
    }
  }

  const unsubscribe = session.subscribe(handleChange);
  handleChange();

  return {
    wake: () => schedule((v) => chooseMove(v, random)),
    dispose() {
      isDisposed = true;
      unsubscribe();
      if (timer !== null) clearTimeout(timer);
      timer = null;
    },
  };
}
