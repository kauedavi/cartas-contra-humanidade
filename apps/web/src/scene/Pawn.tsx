import type { ExpressionId, Skin } from '@cah/customization';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { ConeGeometry, CylinderGeometry, MathUtils, type Group } from 'three';
import type { CardBack } from './cardTexture';
import { Avatar, HEAD_RADIUS, hatTop, headTopY, type AvatarEmote, type AvatarLive } from './avatar';
import { ChatBubble } from './ChatBubble';
import { NameLabel } from './NameLabel';

// Geometrias da coroa do Czar, compartilhadas por todos os peões.
const CROWN_BAND_GEOMETRY = new CylinderGeometry(0.13, 0.13, 0.07, 20, 1, true);
const CROWN_SPIKE_GEOMETRY = new ConeGeometry(0.03, 0.08, 8);
const CROWN_SPIKES = 6;
const CROWN_COLOR = '#ffc94d';
/** A coroa do Czar flutua um pouco acima do chapéu (ou da cabeça). */
const CROWN_GAP = 0.06;
/** Espaço entre o topo do chapéu e a plaquinha de nome. */
const LABEL_GAP = 0.22;
/** O balão do chat fica acima da plaquinha. */
const BUBBLE_GAP = 0.36;
const BOUNCE_HEIGHT = 0.18;
const BOUNCE_SPEED = 9;
const FOLLOW_SPEED = 8;

export interface PawnProps {
  skin: Skin;
  expression: ExpressionId;
  /** Texto da plaquinha acima da cabeça (nome e pontos). */
  label: string;
  isCzar: boolean;
  /** Pula de alegria (ganhou a rodada). */
  isCelebrating: boolean;
  /** Desconectado: fica meio transparente. */
  isDimmed: boolean;
  /** Quantas cartas ele tem na mão. */
  cardCount: number;
  /** Verso das cartas na mão do boneco (padrão: o branco do CAH). */
  cardBack?: CardBack;
  /** O que o jogador está fazendo agora (olhar, cartas), lido a cada quadro. */
  readLive: () => AvatarLive | null;
  /** Semente das ações à toa (cada lugar da mesa faz coisas diferentes). */
  seed: number;
  /** Gesto de emote em andamento (RE-02). */
  emote?: AvatarEmote | null;
  /** Última mensagem do chat, mostrada num balão (`key` muda a cada mensagem). */
  bubble?: PawnBubble | null;
}

export interface PawnBubble {
  readonly key: number;
  readonly text: string;
}

/**
 * Lugar de um jogador na mesa: o boneco com a skin dele, a coroa quando é o Czar
 * e a plaquinha de nome. A frente aponta para +Z; quem posiciona gira o peão para a mesa.
 */
export function Pawn({
  skin,
  expression,
  label,
  isCzar,
  isCelebrating,
  isDimmed,
  cardCount,
  cardBack,
  readLive,
  seed,
  emote = null,
  bubble = null,
}: PawnProps) {
  const body = useRef<Group>(null);
  const crown = useRef<Group>(null);
  const top = headTopY(hatTop(skin.hat, HEAD_RADIUS));

  useFrame(({ clock }, delta) => {
    if (body.current) {
      const bounce = isCelebrating ? Math.abs(Math.sin(clock.elapsedTime * BOUNCE_SPEED)) : 0;
      body.current.position.y = MathUtils.damp(
        body.current.position.y,
        bounce * BOUNCE_HEIGHT,
        FOLLOW_SPEED,
        delta,
      );
    }
    if (crown.current) {
      // A coroa "brota" em cima de quem vira Czar e encolhe quando deixa de ser.
      const scale = MathUtils.damp(crown.current.scale.x, isCzar ? 1 : 0, FOLLOW_SPEED, delta);
      crown.current.scale.setScalar(scale);
      crown.current.visible = scale > 0.01;
      crown.current.rotation.y = clock.elapsedTime * 0.8;
    }
  });

  return (
    <group ref={body}>
      <Avatar
        skin={skin}
        expression={expression}
        place="table"
        isCelebrating={isCelebrating}
        cardCount={cardCount}
        cardBack={cardBack}
        readLive={readLive}
        seed={seed}
        isDimmed={isDimmed}
        emote={emote}
      />
      <group ref={crown} position-y={top + CROWN_GAP} scale={0}>
        <mesh geometry={CROWN_BAND_GEOMETRY}>
          <meshStandardMaterial color={CROWN_COLOR} metalness={0.6} roughness={0.3} />
        </mesh>
        {Array.from({ length: CROWN_SPIKES }, (_, index) => {
          const angle = (index / CROWN_SPIKES) * Math.PI * 2;
          return (
            <mesh
              key={index}
              geometry={CROWN_SPIKE_GEOMETRY}
              position={[Math.sin(angle) * 0.12, 0.07, Math.cos(angle) * 0.12]}
            >
              <meshStandardMaterial color={CROWN_COLOR} metalness={0.6} roughness={0.3} />
            </mesh>
          );
        })}
      </group>
      <NameLabel text={label} y={top + LABEL_GAP} />
      {bubble && <ChatBubble key={bubble.key} text={bubble.text} y={top + BUBBLE_GAP} />}
    </group>
  );
}
