import type { UnoView } from '@cah/protocol';
import { useEffect, useRef, useState } from 'react';
import {
  drawFlightsBetween,
  nextDiscard,
  shoutsBetween,
  type DiscardEntry,
  type DrawFlight,
} from './tableEvents';

/** Quanto tempo o balão do grito fica em cima do boneco. */
const SHOUT_MS = 2500;

/** Um lote de compras voando. `id` muda a cada lote novo (as cartas remontam e voam de novo). */
export interface DrawBatch {
  readonly id: number;
  readonly flights: readonly DrawFlight[];
}

/** Balões de grito em andamento, por jogador. `key` muda a cada grito novo. */
export type ShoutBubbles = Readonly<
  Record<string, { readonly key: number; readonly text: string }>
>;

interface Tracked {
  readonly view: UnoView;
  readonly discard: readonly DiscardEntry[];
  readonly draws: DrawBatch;
  readonly shouts: ShoutBubbles;
  readonly shoutCount: number;
}

/**
 * Compara cada visão nova com a anterior e guarda o que a mesa 3D precisa mostrar:
 * o descarte com as últimas cartas, as compras voando e os gritos de "SUN!".
 * A comparação acontece durante a renderização (guardando a visão anterior no estado),
 * como o React recomenda para reagir a mudanças de props.
 */
export function useTableEvents(view: UnoView) {
  const [tracked, setTracked] = useState<Tracked>(() => ({
    view,
    discard: nextDiscard([], null, view),
    draws: { id: 0, flights: [] },
    shouts: {},
    shoutCount: 0,
  }));

  if (tracked.view !== view) {
    setTracked(advance(tracked, view));
  }

  const { shouts } = tracked;
  // Cada grito some sozinho depois de `SHOUT_MS` (um temporizador por grito novo).
  const scheduled = useRef(0);
  const timers = useRef<number[]>([]);
  useEffect(() => {
    const fresh = Object.entries(shouts).filter(([, shout]) => shout.key > scheduled.current);
    for (const [playerId, shout] of fresh) {
      scheduled.current = Math.max(scheduled.current, shout.key);
      const timer = window.setTimeout(() => {
        setTracked((current) => withoutShout(current, playerId, shout.key));
      }, SHOUT_MS);
      timers.current.push(timer);
    }
  }, [shouts]);
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => window.clearTimeout(timer));
  }, []);

  return { discard: tracked.discard, draws: tracked.draws, shouts: tracked.shouts };
}

function advance(tracked: Tracked, view: UnoView): Tracked {
  const previous = tracked.view;
  const flights = drawFlightsBetween(previous, view);
  const newShouts = shoutsBetween(previous, view);
  let shoutCount = tracked.shoutCount;
  const shouts = { ...tracked.shouts };
  for (const shout of newShouts) {
    shoutCount += 1;
    shouts[shout.playerId] = { key: shoutCount, text: shout.text };
  }
  return {
    view,
    discard: nextDiscard(tracked.discard, previous, view),
    draws: flights.length > 0 ? { id: tracked.draws.id + 1, flights } : tracked.draws,
    shouts,
    shoutCount,
  };
}

function withoutShout(tracked: Tracked, playerId: string, key: number): Tracked {
  if (tracked.shouts[playerId]?.key !== key) return tracked;
  const shouts = Object.fromEntries(
    Object.entries(tracked.shouts).filter(([id]) => id !== playerId),
  );
  return { ...tracked, shouts };
}
