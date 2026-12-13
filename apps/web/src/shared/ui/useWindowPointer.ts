import { useEffect, useRef, type RefObject } from 'react';

/** Posição do mouse na janela, de -1 a 1 em cada eixo (0 = centro; y positivo = para cima). */
export interface WindowPointer {
  readonly x: number;
  readonly y: number;
}

/**
 * Congelado, o mouse continua se mexendo na tela, mas o jogo não acompanha: a câmera e o olhar
 * do boneco ficam parados (ex.: enquanto o jogador escolhe na roda de emotes).
 */
let isFrozen = false;

export function freezeWindowPointer(frozen: boolean): void {
  isFrozen = frozen;
}

/**
 * Acompanha o mouse na janela inteira. Fica numa ref (sem re-renderizar a cada movimento):
 * quem precisa lê `ref.current` no momento certo (num quadro 3D, num envio periódico...).
 */
export function useWindowPointer(): RefObject<WindowPointer> {
  const pointer = useRef<WindowPointer>({ x: 0, y: 0 });
  useEffect(() => {
    function handleMove(event: PointerEvent) {
      if (isFrozen) return;
      pointer.current = {
        x: (event.clientX / window.innerWidth) * 2 - 1,
        y: -((event.clientY / window.innerHeight) * 2 - 1),
      };
    }
    window.addEventListener('pointermove', handleMove);
    return () => window.removeEventListener('pointermove', handleMove);
  }, []);
  return pointer;
}
