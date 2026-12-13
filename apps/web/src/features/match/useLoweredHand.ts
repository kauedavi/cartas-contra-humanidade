import { isHandEmote } from '@cah/customization';
import type { PlayerId } from '@cah/engine';
import type { GameSession } from '@cah/protocol';
import { useEffect, useState } from 'react';
import { isTypingTarget, useWindowKeys } from '@/shared/ui';

/** Tecla que levanta ou abaixa as cartas (RE-07). */
export const HAND_KEY = 'c';

/**
 * Mão de cartas abaixada (cartas na mesa) ou levantada (o boneco segura o leque).
 * Ao fazer um emote de mão, o boneco larga as cartas na mesa; a tecla C pega de volta (RE-07).
 */
export function useLoweredHand(session: GameSession, playerId: PlayerId, isEnabled: boolean) {
  const [isLowered, setLowered] = useState(false);

  useEffect(
    () =>
      session.onEmote((event) => {
        if (event.playerId === playerId && isHandEmote(event.emote)) setLowered(true);
      }),
    [session, playerId],
  );

  useWindowKeys(
    {
      onKeyDown(event) {
        if (event.key.toLowerCase() !== HAND_KEY || event.repeat) return;
        if (isTypingTarget(event.target) || event.ctrlKey || event.altKey || event.metaKey) return;
        setLowered((current) => !current);
      },
    },
    isEnabled,
  );

  return { isLowered, toggle: () => setLowered(!isLowered) };
}
