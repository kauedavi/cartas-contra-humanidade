import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { DoubleSide, MathUtils, PlaneGeometry, type Group } from 'three';
import { cardBackTexture, type CardColor } from './cardTexture';
import type { Vec3 } from './seating';

const CARD_GEOMETRY = new PlaneGeometry(1, 1.4);
/** Altura extra do arco no meio do voo. */
const ARC_HEIGHT = 0.35;
/** A carta sai do tamanho do monte e chega do tamanho das cartinhas na mão do boneco. */
const START_WIDTH = 0.22;
const END_WIDTH = 0.11;

export interface FlyingCard3DProps {
  color: CardColor;
  from: Vec3;
  to: Vec3;
  /** Segundos parada (escondida) antes de sair. */
  delayS: number;
  durationS: number;
}

/**
 * Carta (de costas) que voa em arco de um ponto a outro e some ao chegar:
 * usada para mostrar alguém comprando do monte. Só enfeite, não é clicável.
 */
export function FlyingCard3D({ color, from, to, delayS, durationS }: FlyingCard3DProps) {
  const card = useRef<Group>(null);
  const elapsed = useRef(0);
  const heading = Math.atan2(to[0] - from[0], to[2] - from[2]);

  useFrame((_, delta) => {
    const group = card.current;
    if (!group) return;
    elapsed.current += delta;
    const t = (elapsed.current - delayS) / durationS;
    group.visible = t >= 0 && t < 1;
    if (!group.visible) return;
    const eased = t * t * (3 - 2 * t);
    group.position.set(
      MathUtils.lerp(from[0], to[0], eased),
      MathUtils.lerp(from[1], to[1], eased) + Math.sin(Math.PI * t) * ARC_HEIGHT,
      MathUtils.lerp(from[2], to[2], eased),
    );
    // Sai deitada do monte e chega quase de pé, como quem pega a carta na mão.
    group.rotation.set(MathUtils.lerp(-Math.PI / 2, -0.3, eased), heading, 0, 'YXZ');
    group.scale.setScalar(MathUtils.lerp(START_WIDTH, END_WIDTH, eased));
  });

  return (
    <group ref={card} visible={false}>
      <mesh geometry={CARD_GEOMETRY}>
        <meshStandardMaterial map={cardBackTexture(color)} roughness={0.8} side={DoubleSide} />
      </mesh>
    </group>
  );
}
