import type { Skin } from '@cah/customization';
import type { UnoPublicPlayer } from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { Canvas } from '@react-three/fiber';
import {
  CameraRig,
  CardDeck3D,
  ColorBadge3D,
  DirectionRing3D,
  FIRST_PERSON_FOV,
  ImpactBurst3D,
  Pawn,
  Room,
  SEAT_GAP,
  SunCard3D,
  Table,
  TurnMarker3D,
  facingCenter,
  pointOnCircle,
  seatHandsPoint,
  sunColorHex,
  type AvatarLive,
} from '@/scene';
import { graphicsProfile, useGraphicsQuality } from '@/shared/graphics';
import { playerSkin } from '@/shared/skin';
import { expressionWith, handEmoteOf, type SocialActivity } from '@/shared/social';
import { DrawFlights } from './DrawFlights';
import { burstFor, showsOwnPawn, unoShotFor, type Burst } from './unoShots';
import {
  COLOR_BADGE_POINT,
  DECK_POINT,
  DECK_SCALE,
  TABLE_CARD_WIDTH,
  deckFill,
  discardPose,
  unoRoomRotationOf,
  unoSeatsOf,
  unoTableRadiusOf,
} from './unoTableLayout';
import { useTableEvents } from './useTableEvents';
import styles from './UnoTable3D.module.css';

const CAMERA = {
  fov: FIRST_PERSON_FOV,
  near: 0.05,
  far: 40,
  position: [0, 2.5, 4] as [number, number, number],
};
/** Feltro roxo escuro, combinando com o neon das cartas. */
const SUN_FELT = '#2a1f5c';
const GOLD = '#ffb627';
const WHITE = '#ffffff';

interface UnoTable3DProps {
  view: UnoView;
  skins: Readonly<Record<string, Skin>>;
  /** O que cada jogador está fazendo agora (olhar, cartas na mão), lido a cada quadro. */
  readPresence: (playerId: string) => AvatarLive | null;
  /** Emotes e balões de chat em andamento de cada jogador. */
  activity: SocialActivity;
  isMotionReduced: boolean;
  /** Presente quando dá para comprar agora (clicar no monte compra). */
  onDraw?: () => void;
}

/**
 * Mesa 3D do SUN (etapa U5), no mesmo quarto e com os mesmos bonecos do CAH: monte de compra,
 * descarte com as últimas cartas, setas do sentido, luz na vez, selo da cor atual e as cartas
 * voando. Só desenha: as regras continuam no anfitrião.
 */
export function UnoTable3D({
  view,
  skins,
  readPresence,
  activity,
  isMotionReduced,
  onDraw,
}: UnoTable3DProps) {
  const seats = unoSeatsOf(view);
  const radius = unoTableRadiusOf(view);
  const { discard, draws, shouts } = useTableEvents(view);
  const shot = unoShotFor(view, { seats, radius }, isMotionReduced);
  const visibleSeats = seats.filter((seat) => !seat.isMe || showsOwnPawn(shot));
  const quality = useGraphicsQuality();
  const profile = graphicsProfile(quality);
  const { phase } = view;
  const turn = phase.kind === 'turn' ? phase : null;
  const winnerId = phase.kind === 'handOver' || phase.kind === 'gameOver' ? phase.winnerId : null;
  const currentSeat = seats.find((seat) => seat.player.id === turn?.currentId);
  const accent = turn ? sunColorHex(turn.color) : GOLD;
  const lastPlayed = discard.at(-1);
  const burst = lastPlayed?.playedBy && !isMotionReduced ? burstFor(lastPlayed.card) : null;

  return (
    <div className={styles.scene} role="img" aria-label="Mesa 3D do SUN">
      {/* Trocar a qualidade recria a cena: os materiais só passam a usar sombra quando são montados. */}
      <Canvas
        key={quality}
        camera={CAMERA}
        dpr={[1, profile.maxDpr]}
        shadows={profile.shadowMapSize !== null && 'percentage'}
      >
        <Room profile={profile} rotationY={unoRoomRotationOf(view)} />
        <Table radius={radius} feltColor={SUN_FELT} />
        {view.phase.kind !== 'lobby' && (
          <CardDeck3D
            color="sun"
            position={DECK_POINT}
            rotationY={0.1}
            scale={DECK_SCALE}
            fill={deckFill(view.drawPileSize)}
            onSelect={onDraw}
            glowColor={onDraw ? accent : undefined}
          />
        )}
        {discard.map((entry, index) => {
          const seat = seats.find((s) => s.player.id === entry.playedBy);
          return (
            <SunCard3D
              key={entry.card.id}
              card={entry.card}
              {...discardPose(entry.card.id, discard.length - 1 - index)}
              width={TABLE_CARD_WIDTH}
              isFaceUp
              from={seat ? seatHandsPoint(seat.angle, radius) : undefined}
            />
          );
        })}
        {burst && lastPlayed && (
          <ImpactBurst3D
            key={lastPlayed.card.id}
            position={discardPose(lastPlayed.card.id, 0).position}
            color={burstHex(burst)}
            size={burst.size}
          />
        )}
        {turn && (
          <>
            <ColorBadge3D color={turn.color} position={COLOR_BADGE_POINT} />
            <DirectionRing3D radius={radius} direction={turn.direction} color={accent} />
          </>
        )}
        {currentSeat && <TurnMarker3D angle={currentSeat.angle} radius={radius} color={accent} />}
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
                expression={expressionWith(emote, skin.face.defaultExpression)}
                label={pawnLabel(seat.player, view)}
                isCzar={false}
                isCelebrating={seat.player.id === winnerId}
                isDimmed={!seat.player.connected}
                cardCount={seat.player.handSize}
                cardBack="sun"
                readLive={() => readPresence(seat.player.id)}
                seed={seat.index + 1}
                emote={handEmoteOf(emote)}
                bubble={shouts[seat.player.id] ?? activity.bubbles[seat.player.id] ?? null}
              />
            </group>
          );
        })}
        <DrawFlights batch={draws} seats={seats} radius={radius} />
        <CameraRig shot={shot} />
      </Canvas>
    </div>
  );
}

function burstHex(burst: Burst): string {
  if (burst.color === 'gold') return GOLD;
  if (burst.color === 'white') return WHITE;
  return sunColorHex(burst.color);
}

/** Plaquinha: nome, cartas na mão e (no modo pontos) os pontos. */
function pawnLabel(player: UnoPublicPlayer, view: UnoView): string {
  const cards = `${player.handSize} ${player.handSize === 1 ? 'carta' : 'cartas'}`;
  if (view.settings.scoring !== 'points') return `${player.name} · ${cards}`;
  return `${player.name} · ${cards} · ${player.score} pts`;
}
