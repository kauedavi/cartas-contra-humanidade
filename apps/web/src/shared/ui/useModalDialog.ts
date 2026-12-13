import { useLayoutEffect, useRef, type RefObject } from 'react';

/**
 * Abre um `<dialog>` nativo como janela modal enquanto o componente existe: ela prende o foco
 * e o Esc dispara o evento `cancel`. Ao sair, fecha com `close()` antes de o React tirar o
 * elemento da página (a limpeza de um layout effect roda antes disso): só o `close()` faz o
 * navegador devolver o foco ao botão que abriu a janela, e quem usa teclado não se perde.
 */
export function useModalDialog(): RefObject<HTMLDialogElement | null> {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    return () => element?.close();
  }, []);
  return dialog;
}
