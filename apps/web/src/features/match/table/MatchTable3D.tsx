import type { Skin } from '@cah/customization';
import type { PlayerId, PlayerView, PublicPlayer } from '@cah/engine';
import { Canvas } from '@react-three/fiber';
import {
  CameraRig,
  CardDeck3D,
  FIRST_PERSON_FOV,
  Pawn,
  PlayingCard3D,
  Room,
  SEAT_GAP,
  Table,
  facingCenter,
  pointOnCircle,
  type AvatarLive,
} from '@/scene';
import { graphicsProfile, useGraphicsQuality } from '@/shared/graphics';
import { playerSkin } from '@/shared/skin';
import { expressionWith, handEmoteOf, type SocialActivity } from '@/shared/social';
import { czarIdOf } from '../matchView';
import { shotFor, showsOwnPawn, type Cinematic } from './cinematics';
import { FlyingCards } from './FlyingCards';
import { pawnExpression } from './pawnExpression';
import {
  roomRotationOf,
  seatsOf,
  tableCardsOf,
  tableRadiusOf,
  type CardAction,
} from './tableLayout';
import { DECK_POINTS } from './tablePoints';
import { useCardFlights } from './useCardFlights';
import styles from './MatchTable3D.module.css';

const CAMERA = {
  fov: FIRST_PERSON_FOV,
  near: 0.05,
  far: 40,
  position: [0, 2.5, 4] as [number, number, number],
};

interface MatchTable3DProps {
  view: PlayerView;
  skins: Readonly<Record<PlayerId, Skin>>;
  /** Resposta marcada pelo Czar (destacada na mesa). */
  chosenAnswer: number | null;
  cinematic: Cinematic | null;
  /** O que cada jogador está fazendo agora (olhar, cartas na mão), lido a cada quadro. */
  readPresence: (playerId: PlayerId) => AvatarLive | null;
  /** Emotes e balões de chat em andamento de cada jogador. */
  activity: SocialActivity;
  onCardAction: (action: CardAction) => void;
}

/**
 * Mesa 3D da partida: os bonecos de cada jogador nos lugares (olhando e segurando as cartas
 * como o jogador de verdade), os montes de compra, as cartas na mesa e a câmera em primeira
 * pessoa ou num momento de cinema. Só desenha: as regras continuam no anfitrião.
 */
export function MatchTable3D({
  view,
  skins,
  chosenAnswer,
  cinematic,
  readPresence,
  activity,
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
  const flights = useCardFlights(view);
  const quality = useGraphicsQuality();
  const profile = graphicsProfile(quality);

  return (
    <div className={styles.scene} role="img" aria-label="Mesa 3D da partida">
      {/* Trocar a qualidade recria a cena: os materiais só passam a usar sombra quando são montados. */}
      <Canvas
        key={quality}
        camera={CAMERA}
        dpr={[1, profile.maxDpr]}
        // 'percentage' = PCFShadowMap. O padrão do R3F (PCFSoft) foi removido do three r18x:
        // ele cai no mesmo PCF, só que avisando no console a cada cena.
        shadows={profile.shadowMapSize !== null && 'percentage'}
      >
        <Room profile={profile} rotationY={roomRotationOf(view)} />
        <Table radius={radius} />
        <CardDeck3D color="white" position={DECK_POINTS.white} rotationY={0.12} />
        <CardDeck3D color="black" position={DECK_POINTS.black} rotationY={-0.1} />
        {visibleSeats.map((seat) => {
          const skin = playerSkin(skins, seat.player.id, seat.index);
          const emote = activity.emotes[seat.player.id];
          return (
            <group
              key={seat.player.id}
              position={pointOnCircle(seat.angle, radius + SEAT_GAP, 0)}
              rotation-y={facingCenter(seat.angle)}
            >
              <Pawn
                skin={skin}
                expression={expressionWith(
                  emote,
                  pawnExpression(view, seat.player.id, skin.face.defaultExpression),
                )}
                label={pawnLabel(seat.player)}
                isCzar={seat.player.id === czarId}
                isCelebrating={seat.player.id === roundWinnerId}
                isDimmed={!seat.player.connected}
                cardCount={seat.player.handSize}
                readLive={() => readPresence(seat.player.id)}
                seed={seat.index + 1}
                emote={handEmoteOf(emote)}
                bubble={activity.bubbles[seat.player.id] ?? null}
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
        <FlyingCards batch={flights} seats={seats} radius={radius} />
        <CameraRig shot={shot} />
      </Canvas>
    </div>
  );
}

function pawnLabel(player: PublicPlayer): string {
  return `${player.name} · ${player.score} ${player.score === 1 ? 'ponto' : 'pontos'}`;
}
