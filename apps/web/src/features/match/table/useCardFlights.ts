import type { PlayerView } from '@cah/engine';
import { useState } from 'react';
import { flightsBetween, type CardFlight } from './cardFlights';

/** Um lote de cartas voando, disparado por uma mudança da visão. `id` muda a cada lote novo. */
export interface FlightBatch {
  readonly id: number;
  readonly flights: readonly CardFlight[];
}

/**
 * Compara cada visão nova com a anterior e devolve o último lote de cartas voando.
 * A comparação acontece durante a renderização (guardando a visão anterior no estado),
 * como o React recomenda para reagir a mudanças de props, sem `useEffect`.
 */
export function useCardFlights(view: PlayerView): FlightBatch {
  const [tracked, setTracked] = useState(() => ({
    view,
    batch: { id: 0, flights: flightsBetween(null, view) },
  }));
  if (tracked.view !== view) {
    const flights = flightsBetween(tracked.view, view);
    const batch = flights.length > 0 ? { id: tracked.batch.id + 1, flights } : tracked.batch;
    setTracked({ view, batch });
  }
  return tracked.batch;
}
