import { FlyingCard3D } from '@/scene';
import type { SeatModel } from './tableLayout';
import { BLACK_DRAW_S, DECK_POINTS, seatHandsPoint } from './tablePoints';
import type { FlightBatch } from './useCardFlights';

/** Mais cartas que isso voando para a mesma pessoa só polui a cena. */
const MAX_CARDS_PER_PLAYER = 4;
const WHITE_FLIGHT_S = 0.7;
/** Intervalo entre as cartas de um jogador e entre um jogador e o próximo. */
const CARD_STAGGER_S = 0.1;
const SEAT_STAGGER_S = 0.12;
/** As cartas saem do topo do monte. */
const DECK_TOP = 0.06;

interface FlyingCardsProps {
  batch: FlightBatch;
  seats: readonly SeatModel[];
  radius: number;
}

/** As cartas do lote atual voando dos montes para as mãos dos jogadores. */
export function FlyingCards({ batch, seats, radius }: FlyingCardsProps) {
  return batch.flights.flatMap((flight) => {
    const seat = seats.find((s) => s.player.id === flight.playerId);
    if (!seat) return [];
    const to = seatHandsPoint(seat.angle, radius);
    const deck = DECK_POINTS[flight.kind];
    const from = [deck[0], deck[1] + DECK_TOP, deck[2]] as const;

    if (flight.kind === 'black') {
      return [
        <FlyingCard3D
          key={`${batch.id}-preta`}
          color="black"
          from={from}
          to={to}
          delayS={0}
          durationS={BLACK_DRAW_S}
        />,
      ];
    }
    return Array.from({ length: Math.min(flight.count, MAX_CARDS_PER_PLAYER) }, (_, index) => (
      <FlyingCard3D
        key={`${batch.id}-${flight.playerId}-${index}`}
        color="white"
        from={from}
        to={to}
        delayS={seat.index * SEAT_STAGGER_S + index * CARD_STAGGER_S}
        durationS={WHITE_FLIGHT_S}
      />
    ));
  });
}
