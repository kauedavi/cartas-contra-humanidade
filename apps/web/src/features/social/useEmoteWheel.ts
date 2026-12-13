import type { EmoteKind } from '@cah/customization';
import { useState } from 'react';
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

  const close = () => setState((current) => ({ ...CLOSED, page: current.page }));
  const pick = (index: number) => {
    onPick(state.page, index);
    close();
  };

  useWindowKeys(
    {
      onKeyDown(event) {
        if (event.key === 'Escape' && state.isOpen) return close();
        if (event.key.toLowerCase() !== WHEEL_KEY || event.repeat) return;
        if (isTypingTarget(event.target) || event.ctrlKey || event.altKey || event.metaKey) return;
        event.preventDefault();
        if (!state.isOpen) setState({ ...CLOSED, page: state.page, isOpen: true, openedBy: 'key' });
        else if (state.isSticky) close();
      },
      onKeyUp(event) {
        if (event.key.toLowerCase() !== WHEEL_KEY || !state.isOpen || state.isSticky) return;
        if (state.highlighted !== null) pick(state.highlighted);
        else setState({ ...state, isSticky: true });
      },
    },
    isEnabled,
  );

  return {
    state,
    /** Abre (ou fecha) pelo botão, já no modo de clicar. */
    toggle: () =>
      setState(
        state.isOpen
          ? { ...CLOSED, page: state.page }
          : { ...state, isOpen: true, isSticky: true, openedBy: 'button' },
      ),
    close,
    pick,
    highlight: (highlighted: number | null) =>
      setState((current) =>
        current.highlighted === highlighted ? current : { ...current, highlighted },
      ),
    setPage: (page: EmoteKind) => setState((current) => ({ ...current, page, highlighted: null })),
  };
}
