import { isHandEmote } from '@cah/customization';
import type { GameSession } from '@cah/protocol';
import { useEffect, useState } from 'react';
import { isTypingTarget, useWindowKeys } from '@/shared/ui';

interface LoweredHandOptions {
  /** Tecla (minúscula) que larga as cartas na mesa ou pega de volta. Cada jogo escolhe a sua. */
  readonly key: string;
  /** Desligado (no 2D, por exemplo), a tecla não faz nada. */
  readonly isEnabled: boolean;
}

/**
 * Mão de cartas abaixada (cartas na mesa) ou levantada (o boneco segura o leque), no 3D.
 * Ao fazer um emote de mão, o boneco larga as cartas na mesa; a tecla pega de volta (RE-07).
 */
export function useLoweredHand(
  session: GameSession,
  playerId: string,
  { key, isEnabled }: LoweredHandOptions,
) {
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
        if (event.key.toLowerCase() !== key || event.repeat) return;
        if (isTypingTarget(event.target) || event.ctrlKey || event.altKey || event.metaKey) return;
        setLowered((current) => !current);
      },
    },
    isEnabled,
  );

  return { isLowered, toggle: () => setLowered(!isLowered) };
}
