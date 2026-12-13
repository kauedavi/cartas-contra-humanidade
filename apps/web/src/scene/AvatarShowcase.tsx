import type { ExpressionId, Skin } from '@cah/customization';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { CircleGeometry, type Group } from 'three';
import { Avatar, HEAD_RADIUS, hatTop, headTopY, type AvatarEmote } from './avatar';
import { ChatBubble } from './ChatBubble';
import { NameLabel } from './NameLabel';
import type { PawnBubble } from './Pawn';
import { useDragSpin, type SpinControl } from './useDragSpin';

export type ShowcaseMotion = 'spin' | 'sway' | 'still';

export interface ShowcaseAvatar {
  readonly id: string;
  readonly skin: Skin;
  readonly expression: ExpressionId;
  /** Nome acima da cabeça (opcional). */
  readonly label?: string;
  /** Gesto de emote em andamento. */
  readonly emote?: AvatarEmote | null;
  /** Última mensagem do chat, num balão acima do nome. */
  readonly bubble?: PawnBubble | null;
}

interface AvatarShowcaseProps {
  avatars: readonly ShowcaseAvatar[];
  /** Descrição para leitores de tela. */
  description: string;
  /**
   * Movimento automático: `spin` gira devagar (editor), `sway` balança (lobby),
   * `still` fica parado (quem pede menos movimento no sistema).
   */
  motion?: ShowcaseMotion;
  className?: string;
}

const SPACING = 0.85;
/** Espaço entre o topo do chapéu e o nome. */
const LABEL_GAP = 0.18;
const BUBBLE_GAP = 0.3;
const FOV = 30;
const LOOK_AT_Y = 1.1;
/** Altura que precisa caber na tela (do chão até o balão de chat acima do chapéu mais alto). */
const VISIBLE_HEIGHT = 2.5;
const SWAY = 0.35;
const SHADOW_GEOMETRY = new CircleGeometry(0.32, 32);

/**
 * Vitrine 3D de bonecos lado a lado, de frente para a câmera.
 * Usada no lobby (todos os jogadores) e no editor de skin (só o seu). Arraste para girar.
 */
export function AvatarShowcase({
  avatars,
  description,
  motion = 'sway',
  className,
}: AvatarShowcaseProps) {
  const { spin, handlers } = useDragSpin();
  return (
    <div
      className={className}
      role="img"
      aria-label={`${description} Arraste ou use as setas para girar.`}
      tabIndex={0}
      {...handlers}
    >
      <Canvas camera={{ fov: FOV, near: 0.1, far: 50 }} dpr={[1, 2]}>
        <hemisphereLight args={['#ffffff', '#4a3b5c', 1.6]} />
        <directionalLight position={[2, 4, 3]} intensity={2.2} />
        <CameraFit count={avatars.length} />
        <SpinDriver spin={spin} isSpinning={motion === 'spin'} />
        {avatars.map((avatar, index) => (
          <ShowcaseSlot
            key={avatar.id}
            avatar={avatar}
            x={(index - (avatars.length - 1) / 2) * SPACING}
            phase={index}
            spin={spin}
            isSwaying={motion === 'sway'}
            isAnimated={motion !== 'still'}
          />
        ))}
      </Canvas>
    </div>
  );
}

interface ShowcaseSlotProps {
  avatar: ShowcaseAvatar;
  x: number;
  phase: number;
  spin: SpinControl;
  isSwaying: boolean;
  /** Faz as ações à toa (falso para quem pede menos movimento). */
  isAnimated: boolean;
}

function ShowcaseSlot({ avatar, x, phase, spin, isSwaying, isAnimated }: ShowcaseSlotProps) {
  const group = useRef<Group>(null);
  const top = headTopY(hatTop(avatar.skin.hat, HEAD_RADIUS));

  useFrame(({ clock }) => {
    if (!group.current) return;
    const sway = isSwaying ? Math.sin(clock.elapsedTime * 0.8 + phase) * SWAY : 0;
    group.current.rotation.y = spin.angle + sway;
  });

  return (
    <group position-x={x}>
      <mesh geometry={SHADOW_GEOMETRY} rotation-x={-Math.PI / 2} position-y={0.001}>
        <meshBasicMaterial color="#000000" transparent opacity={0.25} />
      </mesh>
      <group ref={group}>
        <Avatar
          skin={avatar.skin}
          expression={avatar.expression}
          seed={phase}
          isFidgeting={isAnimated}
          emote={avatar.emote}
        />
      </group>
      {avatar.label && <NameLabel text={avatar.label} y={top + LABEL_GAP} />}
      {avatar.bubble && (
        <ChatBubble key={avatar.bubble.key} text={avatar.bubble.text} y={top + BUBBLE_GAP} />
      )}
    </group>
  );
}

/** Gira a vitrine sozinha (uma vez por quadro, para todos os bonecos), menos durante o arrasto. */
function SpinDriver({ spin, isSpinning }: { spin: SpinControl; isSpinning: boolean }) {
  useFrame((_, delta) => {
    if (isSpinning) spin.advance(delta);
  });
  return null;
}

/** Afasta a câmera até caberem todos os bonecos, na largura e na altura da tela. */
function CameraFit({ count }: { count: number }) {
  const camera = useThree((state) => state.camera);
  const aspect = useThree((state) => state.size.width / Math.max(1, state.size.height));

  useEffect(() => {
    const halfFov = ((FOV / 2) * Math.PI) / 180;
    const forHeight = VISIBLE_HEIGHT / (2 * Math.tan(halfFov));
    const forWidth = (Math.max(1, count) * SPACING + 0.4) / (2 * Math.tan(halfFov) * aspect);
    const distance = Math.max(forHeight, forWidth);
    camera.position.set(0, LOOK_AT_Y + 0.25, distance);
    camera.lookAt(0, LOOK_AT_Y, 0);
  }, [camera, aspect, count]);

  return null;
}
