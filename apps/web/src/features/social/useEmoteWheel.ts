import type { EmoteKind } from '@cah/customization';
import { useRef, useState } from 'react';
import { isTypingTarget, useWindowKeys } from '@/shared/ui';

/** Tecla da roda de emotes (RE-01). */
export const WHEEL_KEY = 'e';

export interface WheelState {
  readonly isOpen: boolean;
  /** Página da roda: gestos de mão ou caretas. */
  readonly page: EmoteKind;
  /** Opção apontada pelo mouse (índice na página), ou `null`. */
  readonly highlighted: number | null;
  /**
   * `true` = a roda fica aberta sem segurar a tecla (aberta pelo botão, ou a tecla foi solta
   * sem apontar nada): escolhe-se com clique ou teclado, e fecha com Esc.
   */
  readonly isSticky: boolean;
  /** Aberta pela tecla (o mouse estava mirando alguém) ou pelo botão (mouse no botão). */
  readonly openedBy: 'key' | 'button';
}

const CLOSED: WheelState = {
  isOpen: false,
  page: 'hand',
  highlighted: null,
  isSticky: false,
  openedBy: 'key',
};

/**
 * Comportamento da roda de emotes: segurar `E` abre; mirar com o mouse e soltar faz o emote.
 * Soltar sem mirar deixa a roda aberta para clicar. `onPick` recebe a página e a opção.
 */
export function useEmoteWheel(
  onPick: (page: EmoteKind, index: number) => void,
  isEnabled: boolean,
) {
  const [state, setState] = useState<WheelState>(CLOSED);
  // Espelho síncrono do estado. A mira chega por movimento do mouse, que o React só desenha
  // numa tarefa seguinte: soltando o E logo depois de mirar (comum numa aba ocupada com a
  // cena 3D), o estado da última renderização ainda não tem a opção marcada. As decisões
  // leem daqui, que é atualizado na hora.
  const latest = useRef(state);

  function commit(next: WheelState) {
    latest.current = next;
    setState(next);
  }

  const close = () => commit({ ...CLOSED, page: latest.current.page });
  const pick = (index: number) => {
    onPick(latest.current.page, index);
    close();
  };

  useWindowKeys(
    {
      onKeyDown(event) {
        const wheel = latest.current;
        if (event.key === 'Escape' && wheel.isOpen) return close();
        if (event.key.toLowerCase() !== WHEEL_KEY || event.repeat) return;
        if (isTypingTarget(event.target) || event.ctrlKey || event.altKey || event.metaKey) return;
        event.preventDefault();
        if (!wheel.isOpen) commit({ ...CLOSED, page: wheel.page, isOpen: true, openedBy: 'key' });
        else if (wheel.isSticky) close();
      },
      onKeyUp(event) {
        const wheel = latest.current;
        if (event.key.toLowerCase() !== WHEEL_KEY || !wheel.isOpen || wheel.isSticky) return;
        if (wheel.highlighted !== null) pick(wheel.highlighted);
        else commit({ ...wheel, isSticky: true });
      },
    },
    isEnabled,
  );

  return {
    state,
    /** Abre (ou fecha) pelo botão, já no modo de clicar. */
    toggle: () => {
      const wheel = latest.current;
      commit(
        wheel.isOpen
          ? { ...CLOSED, page: wheel.page }
          : { ...wheel, isOpen: true, isSticky: true, openedBy: 'button' },
      );
    },
    close,
    pick,
    highlight: (highlighted: number | null) => {
      const wheel = latest.current;
      if (wheel.highlighted !== highlighted) commit({ ...wheel, highlighted });
    },
    setPage: (page: EmoteKind) => commit({ ...latest.current, page, highlighted: null }),
  };
}
