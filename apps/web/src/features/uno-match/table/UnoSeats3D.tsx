import type { Skin } from '@cah/customization';
import type { UnoPublicPlayer } from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { Pawn, SEAT_GAP, TurnAura3D, facingCenter, pointOnCircle, type AvatarLive } from '@/scene';
import { playerSkin } from '@/shared/skin';
import { expressionWith, handEmoteOf, type SocialActivity } from '@/shared/social';
import type { UnoSeat } from './unoTableLayout';
import type { ShoutBubbles } from './useTableEvents';

interface UnoSeats3DProps {
  /** Lugares com boneco à mostra (o do jogador local some na primeira pessoa). */
  seats: readonly UnoSeat[];
  radius: number;
  view: UnoView;
  skins: Readonly<Record<string, Skin>>;
  /** O que cada jogador está fazendo agora (olhar, cartas na mão), lido a cada quadro. */
  readPresence: (playerId: string) => AvatarLive | null;
  /** Emotes e balões de chat em andamento de cada jogador. */
  activity: SocialActivity;
  /** Gritos de "SUN!" em andamento (passam na frente dos balões do chat). */
  shouts: ShoutBubbles;
  /** Cor da aura de quem está na vez (a cor atual da mesa). */
  auraColor: string;
  currentId: string | null;
  winnerId: string | null;
  /** Quem vai receber um acúmulo no vermelho: fica com cara de desespero. */
  desperateId: string | null;
  isMotionReduced: boolean;
}

/**
 * Os bonecos em volta da mesa do SUN: cada um com a skin, a plaquinha e as cartas na mão.
 * Quem está na vez ganha uma aura na cor da mesa (ela acende e apaga aos poucos).
 */
export function UnoSeats3D({
  seats,
  radius,
  view,
  skins,
  readPresence,
  activity,
  shouts,
  auraColor,
  currentId,
  winnerId,
  desperateId,
  isMotionReduced,
}: UnoSeats3DProps) {
  return seats.map((seat) => {
    const { player } = seat;
    const skin = playerSkin(skins, player.id, seat.index);
    const emote = activity.emotes[player.id];
    const expression =
      player.id === desperateId ? 'desperate' : expressionWith(emote, skin.face.defaultExpression);
    return (
      <group
        key={player.id}
        position={pointOnCircle(seat.angle, radius + SEAT_GAP, 0)}
        rotation-y={facingCenter(seat.angle)}
      >
        <TurnAura3D
          color={auraColor}
          isActive={player.id === currentId}
          isAnimated={!isMotionReduced}
        />
        <Pawn
          skin={skin}
          expression={expression}
          label={pawnLabel(player, view)}
          isCzar={false}
          isCelebrating={player.id === winnerId}
          isDimmed={!player.connected}
          cardCount={player.handSize}
          cardBack="sun"
          readLive={() => readPresence(player.id)}
          seed={seat.index + 1}
          emote={handEmoteOf(emote)}
          bubble={shouts[player.id] ?? activity.bubbles[player.id] ?? null}
        />
      </group>
    );
  });
}

/** Plaquinha: nome, cartas na mão e (no modo pontos) os pontos. */
function pawnLabel(player: UnoPublicPlayer, view: UnoView): string {
  const cards = `${player.handSize} ${player.handSize === 1 ? 'carta' : 'cartas'}`;
  if (view.settings.scoring !== 'points') return `${player.name} · ${cards}`;
  return `${player.name} · ${cards} · ${player.score} pts`;
}
