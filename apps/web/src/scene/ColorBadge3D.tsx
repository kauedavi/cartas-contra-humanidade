import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { MathUtils, type Sprite } from 'three';
import type { Vec3 } from './seating';
import { sunColorBadgeTexture, type SunColor } from './sunCard';

const SIZE = 0.14;
const BOB_HEIGHT = 0.025;
const BOB_SPEED = 2;
/** O selo "pula" quando a cor muda. */
const POP_SCALE = 1.6;
const POP_SPEED = 6;

interface ColorBadge3DProps {
  color: SunColor;
  /** Ponto onde o selo flutua. */
  position: Vec3;
}

/**
 * Selo flutuante com o ícone da cor atual (RUV-6): a cor nunca aparece sozinha, tem sempre
 * o ícone (gota, coração, sol, estrela). Fica sempre virado para a câmera.
 */
export function ColorBadge3D({ color, position }: ColorBadge3DProps) {
  const sprite = useRef<Sprite>(null);
  const shown = useRef(color);
  const scale = useRef(1);

  useFrame(({ clock }, delta) => {
    if (!sprite.current) return;
    if (shown.current !== color) {
      shown.current = color;
      scale.current = POP_SCALE;
    }
    scale.current = MathUtils.damp(scale.current, 1, POP_SPEED, delta);
    sprite.current.scale.setScalar(SIZE * scale.current);
    sprite.current.position.y = position[1] + Math.sin(clock.elapsedTime * BOB_SPEED) * BOB_HEIGHT;
  });

  return (
    <sprite ref={sprite} position={position} scale={SIZE}>
      <spriteMaterial map={sunColorBadgeTexture(color)} transparent depthWrite={false} />
    </sprite>
  );
}
