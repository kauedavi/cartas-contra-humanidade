import { BoxGeometry } from 'three';
import { cardBackTexture, type CardColor } from './cardTexture';
import type { Vec3 } from './seating';

/** Monte com cara de "muitas cartas": largura da carta, altura do bolo. */
const DECK_WIDTH = 0.22;
const DECK_THICKNESS = 0.06;
const DECK_GEOMETRY = new BoxGeometry(DECK_WIDTH, DECK_THICKNESS, DECK_WIDTH * 1.4);
/** Cor da lateral do bolo (as bordas das cartas empilhadas). */
const EDGE_COLOR: Readonly<Record<CardColor, string>> = {
  white: '#eeeae2',
  black: '#1c1c1f',
};

interface CardDeck3DProps {
  color: CardColor;
  /** Centro da base do monte, em cima da mesa. */
  position: Vec3;
  rotationY?: number;
}

/** Monte de compra: um bolo de cartas de costas em cima da mesa (só visual). */
export function CardDeck3D({ color, position, rotationY = 0 }: CardDeck3DProps) {
  const edge = EDGE_COLOR[color];
  return (
    <mesh
      geometry={DECK_GEOMETRY}
      position={[position[0], position[1] + DECK_THICKNESS / 2, position[2]]}
      rotation-y={rotationY}
    >
      {/* Faces da caixa, na ordem do Three.js: +x, -x, +y (topo), -y, +z, -z. */}
      <meshStandardMaterial attach="material-0" color={edge} roughness={0.9} />
      <meshStandardMaterial attach="material-1" color={edge} roughness={0.9} />
      <meshStandardMaterial attach="material-2" map={cardBackTexture(color)} roughness={0.8} />
      <meshStandardMaterial attach="material-3" color={edge} roughness={0.9} />
      <meshStandardMaterial attach="material-4" color={edge} roughness={0.9} />
      <meshStandardMaterial attach="material-5" color={edge} roughness={0.9} />
    </mesh>
  );
}
