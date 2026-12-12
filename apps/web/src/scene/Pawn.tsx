import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import {
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  MathUtils,
  SphereGeometry,
  type Group,
} from 'three';
import { useLabelTexture } from './useTexture';

// Geometrias compartilhadas por todos os peões (criar uma por boneco desperdiça memória).
const BODY_GEOMETRY = new CapsuleGeometry(0.22, 0.5, 6, 16);
const HEAD_GEOMETRY = new SphereGeometry(0.2, 24, 16);
const EYE_GEOMETRY = new SphereGeometry(0.035, 12, 8);
const CROWN_BAND_GEOMETRY = new CylinderGeometry(0.13, 0.13, 0.07, 20, 1, true);
const CROWN_SPIKE_GEOMETRY = new ConeGeometry(0.03, 0.08, 8);
const CROWN_SPIKES = 6;

const BODY_Y = 0.55;
const HEAD_Y = 1.12;
const CROWN_Y = HEAD_Y + 0.2;
const LABEL_Y = 1.62;
/** Altura da plaquinha em proporção da tela: o nome tem o mesmo tamanho de perto e de longe. */
const LABEL_SCREEN_HEIGHT = 0.045;
const BOUNCE_HEIGHT = 0.18;
const BOUNCE_SPEED = 9;
const CROWN_SPEED = 8;
const EYE_COLOR = '#1b1426';
const CROWN_COLOR = '#ffc94d';

export interface PawnProps {
  color: string;
  /** Texto da plaquinha acima da cabeça (nome e pontos). */
  label: string;
  isCzar: boolean;
  /** Pula de alegria (ganhou a rodada). */
  isCelebrating: boolean;
  /** Desconectado: fica meio transparente. */
  isDimmed: boolean;
}

/**
 * Peão simples (etapa 4): corpo, cabeça com olhos, coroa quando é o Czar e plaquinha de nome.
 * A frente do boneco aponta para +Z; quem posiciona gira o peão para olhar a mesa.
 */
export function Pawn({ color, label, isCzar, isCelebrating, isDimmed }: PawnProps) {
  const body = useRef<Group>(null);
  const crown = useRef<Group>(null);
  const { texture, aspect } = useLabelTexture(label);
  const opacity = isDimmed ? 0.35 : 1;

  useFrame(({ clock }, delta) => {
    if (body.current) {
      const bounce = isCelebrating ? Math.abs(Math.sin(clock.elapsedTime * BOUNCE_SPEED)) : 0;
      body.current.position.y = MathUtils.damp(
        body.current.position.y,
        bounce * BOUNCE_HEIGHT,
        CROWN_SPEED,
        delta,
      );
    }
    if (crown.current) {
      // A coroa "brota" na cabeça de quem vira Czar e encolhe quando deixa de ser.
      const scale = MathUtils.damp(crown.current.scale.x, isCzar ? 1 : 0, CROWN_SPEED, delta);
      crown.current.scale.setScalar(scale);
      crown.current.visible = scale > 0.01;
    }
  });

  return (
    <group>
      <group ref={body}>
        <mesh geometry={BODY_GEOMETRY} position-y={BODY_Y}>
          <meshStandardMaterial color={color} roughness={0.5} transparent opacity={opacity} />
        </mesh>
        <mesh geometry={HEAD_GEOMETRY} position-y={HEAD_Y}>
          <meshStandardMaterial color={color} roughness={0.5} transparent opacity={opacity} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} geometry={EYE_GEOMETRY} position={[side * 0.07, HEAD_Y + 0.04, 0.18]}>
            <meshBasicMaterial color={EYE_COLOR} />
          </mesh>
        ))}
        <group ref={crown} position-y={CROWN_Y} scale={0}>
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
        <sprite position-y={LABEL_Y} scale={[LABEL_SCREEN_HEIGHT * aspect, LABEL_SCREEN_HEIGHT, 1]}>
          <spriteMaterial map={texture} transparent depthWrite={false} sizeAttenuation={false} />
        </sprite>
      </group>
    </group>
  );
}
