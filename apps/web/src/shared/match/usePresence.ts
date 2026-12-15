import type { PlayerId } from '@cah/engine';
import { IDLE_PRESENCE, type GameSession, type Presence } from '@cah/protocol';
import { useEffect, useRef } from 'react';
import { useWindowPointer } from '@/shared/ui';
import { isSamePresence, presenceOf } from './presence';

/** Intervalo entre envios (no máximo ~7 por segundo, e só quando algo mudou). */
const SEND_INTERVAL_MS = 150;

interface PresenceState {
  /** O jogador está olhando o leque (a mão está à vista: não abaixou as cartas, sem cena). */
  readonly isHoldingCards: boolean;
  /** O olhar segue o mouse (só no 3D, fora das cenas de cinema). */
  readonly tracksPointer: boolean;
}

/**
 * Publica para os outros o que o jogador local está fazendo (olhar, cartas na mão, carta
 * em foco) e lê o que os outros estão fazendo. Nada disso passa pelo React: os bonecos leem
 * a cada quadro (`read`), e o mouse e a carta em foco ficam em refs.
 */
export function usePresence(session: GameSession, playerId: PlayerId, state: PresenceState) {
  const pointer = useWindowPointer();
  const hover = useRef<number | null>(null);
  const latest = useRef(state);
  const own = useRef<Presence>(IDLE_PRESENCE);

  useEffect(() => {
    latest.current = state;
  });

  useEffect(() => {
    function publish() {
      const { isHoldingCards, tracksPointer } = latest.current;
      const next = presenceOf({
        pointer: tracksPointer ? pointer.current : null,
        isHoldingCards,
        hover: hover.current,
      });
      if (isSamePresence(next, own.current)) return;
      own.current = next;
      session.setPresence(next);
    }
    publish();
    const timer = window.setInterval(publish, SEND_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [session, pointer]);

  return {
    /** Carta da mão com o mouse (ou o foco) em cima, ou `null`. */
    setHover(index: number | null) {
      hover.current = index;
    },
    /** Presença de um jogador (a própria vem direto daqui, sem esperar a rede). */
    read(id: PlayerId): Presence | null {
      return id === playerId ? own.current : (session.readPresence()[id] ?? null);
    },
  };
}
