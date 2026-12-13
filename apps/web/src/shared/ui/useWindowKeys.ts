import { useEffect, useLayoutEffect, useRef } from 'react';

/** O jogador está digitando (campo de texto, lista, área editável)? Aí atalhos não valem. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

export interface WindowKeyHandlers {
  readonly onKeyDown?: (event: KeyboardEvent) => void;
  readonly onKeyUp?: (event: KeyboardEvent) => void;
}

/**
 * Escuta o teclado na janela inteira (atalhos do jogo), enquanto `isEnabled`.
 * Os handlers podem mudar a cada renderização sem reinstalar os ouvintes.
 */
export function useWindowKeys(handlers: WindowKeyHandlers, isEnabled = true): void {
  const latest = useRef(handlers);
  // Layout effect: os handlers novos valem assim que a renderização é aplicada, sem esperar
  // os efeitos comuns (que podem atrasar e deixar uma tecla seguinte ver o estado antigo).
  useLayoutEffect(() => {
    latest.current = handlers;
  });

  useEffect(() => {
    if (!isEnabled) return;
    const down = (event: KeyboardEvent) => latest.current.onKeyDown?.(event);
    const up = (event: KeyboardEvent) => latest.current.onKeyUp?.(event);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [isEnabled]);
}
