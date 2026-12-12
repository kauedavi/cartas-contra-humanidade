import type { Skin } from '@cah/customization';
import type { PlayerId, PlayerView, PublicPlayer } from '@cah/engine';
import { Canvas } from '@react-three/fiber';
import {
  CameraRig,
  Pawn,
  PlayingCard3D,
  Room,
  SEAT_GAP,
  Table,
  facingCenter,
  pointOnCircle,
} from '@/scene';
import { playerSkin } from '@/shared/skin';
import { czarIdOf } from '../matchView';
import { shotFor, showsOwnPawn, type Cinematic } from './cinematics';
import { pawnExpression } from './pawnExpression';
import { seatsOf, tableCardsOf, tableRadiusOf, type CardAction } from './tableLayout';
import styles from './MatchTable3D.module.css';

const CAMERA = { fov: 55, near: 0.05, far: 40, position: [0, 2.5, 4] as [number, number, number] };

interface MatchTable3DProps {
  view: PlayerView;
  skins: Readonly<Record<PlayerId, Skin>>;
  /** Resposta marcada pelo Czar (destacada na mesa). */
  chosenAnswer: number | null;
  cinematic: Cinematic | null;
  onCardAction: (action: CardAction) => void;
}

/**
 * Mesa 3D da partida: os bonecos de cada jogador nos lugares, cartas na mesa e a câmera em primeira pessoa
 * ou num momento de cinema. Só desenha: as regras continuam no anfitrião.
 */
export function MatchTable3D({
  view,
  skins,
  chosenAnswer,
  cinematic,
  onCardAction,
}: MatchTable3DProps) {
  const seats = seatsOf(view);
  const radius = tableRadiusOf(view);
  const cards = tableCardsOf(view, chosenAnswer);
  const czarId = czarIdOf(view.phase);
  const roundWinnerId =
    view.phase.kind === 'roundOver' || view.phase.kind === 'gameOver'
      ? view.phase.result.winnerId
      : null;
  const focusAngle =
    seats.find((seat) => seat.player.id === cinematic?.focusPlayerId)?.angle ?? null;
  const shot = shotFor(cinematic, { radius, focusAngle });
  const visibleSeats = seats.filter((seat) => !seat.isMe || showsOwnPawn(cinematic));

  return (
    <div className={styles.scene} role="img" aria-label="Mesa 3D da partida">
      <Canvas camera={CAMERA} dpr={[1, 2]}>
        <Room />
        <Table radius={radius} />
        {visibleSeats.map((seat) => {
          const skin = playerSkin(skins, seat.player.id, seat.index);
          return (
            <group
              key={seat.player.id}
              position={pointOnCircle(seat.angle, radius + SEAT_GAP, 0)}
              rotation-y={facingCenter(seat.angle)}
            >
              <Pawn
                skin={skin}
                expression={pawnExpression(view, seat.player.id, skin.face.defaultExpression)}
                label={pawnLabel(seat.player)}
                isCzar={seat.player.id === czarId}
                isCelebrating={seat.player.id === roundWinnerId}
                isDimmed={!seat.player.connected}
              />
            </group>
          );
        })}
        {cards.map(({ key, action, ...card }) => (
          <PlayingCard3D
            key={key}
            {...card}
            onSelect={action ? () => onCardAction(action) : undefined}
          />
        ))}
        <CameraRig shot={shot} />
      </Canvas>
    </div>
  );
}

function pawnLabel(player: PublicPlayer): string {
  return `${player.name} · ${player.score} ${player.score === 1 ? 'ponto' : 'pontos'}`;
}
