import { FlyingCard3D, seatHandsPoint } from '@/scene';
import type { UnoSeat } from './unoTableLayout';
import { DECK_POINT } from './unoTableLayout';
import type { DrawBatch } from './useTableEvents';

/** Mais cartas que isso voando para a mesma pessoa só polui a cena. */
const MAX_CARDS_PER_PLAYER = 7;
const FLIGHT_S = 0.6;
/** Intervalo entre as cartas de um jogador e entre um jogador e o próximo (mão inicial). */
const CARD_STAGGER_S = 0.08;
const SEAT_STAGGER_S = 0.05;
/** As cartas saem do topo do monte. */
const DECK_TOP = 0.05;

interface DrawFlightsProps {
  batch: DrawBatch;
  seats: readonly UnoSeat[];
  radius: number;
}

/** As cartas compradas voando do monte para as mãos de quem comprou. */
export function DrawFlights({ batch, seats, radius }: DrawFlightsProps) {
  const from = [DECK_POINT[0], DECK_POINT[1] + DECK_TOP, DECK_POINT[2]] as const;
  return batch.flights.flatMap((flight) => {
    const seat = seats.find((s) => s.player.id === flight.playerId);
    if (!seat) return [];
    const to = seatHandsPoint(seat.angle, radius);
    return Array.from({ length: Math.min(flight.count, MAX_CARDS_PER_PLAYER) }, (_, index) => (
      <FlyingCard3D
        key={`${batch.id}-${flight.playerId}-${index}`}
        color="sun"
        from={from}
        to={to}
        delayS={seat.index * SEAT_STAGGER_S + index * CARD_STAGGER_S}
        durationS={FLIGHT_S}
      />
    ));
  });
}
