import type { ThreeEvent } from '@react-three/fiber';
import { BoxGeometry } from 'three';
import { cardBackTexture, type CardBack } from './cardTexture';
import { setCursor, useClickableCursor } from './cursor';
import type { Vec3 } from './seating';

/** Monte com cara de "muitas cartas": largura da carta, altura do bolo. */
const DECK_WIDTH = 0.22;
const DECK_THICKNESS = 0.06;
/** O bolo nunca fica fininho demais para ser visto (nem quando quase acabou). */
const MIN_FILL = 0.15;
const DECK_GEOMETRY = new BoxGeometry(DECK_WIDTH, 1, DECK_WIDTH * 1.4);
/** Faces laterais da caixa (a 2 é o topo, com o verso da carta). */
const EDGE_FACES = [0, 1, 3, 4, 5] as const;
/** Cor da lateral do bolo (as bordas das cartas empilhadas). */
const EDGE_COLOR: Readonly<Record<CardBack, string>> = {
  white: '#eeeae2',
  black: '#1c1c1f',
  sun: '#161236',
};

interface CardDeck3DProps {
  color: CardBack;
  /** Centro da base do monte, em cima da mesa. */
  position: Vec3;
  rotationY?: number;
  /** Quão cheio está o monte, de 0 a 1 (muda a altura do bolo). */
  fill?: number;
  /** Escala do monte (1 = tamanho das cartas do CAH). */
  scale?: number;
  /** Com `onSelect`, o monte é clicável (ex.: comprar uma carta). */
  onSelect?: () => void;
  /** Brilho de destaque na lateral (ex.: dá para comprar agora). */
  glowColor?: string;
}

/** Monte de compra: um bolo de cartas de costas em cima da mesa. */
export function CardDeck3D({
  color,
  position,
  rotationY = 0,
  fill = 1,
  scale = 1,
  onSelect,
  glowColor,
}: CardDeck3DProps) {
  const edge = EDGE_COLOR[color];
  const height = DECK_THICKNESS * Math.max(MIN_FILL, Math.min(1, fill));
  useClickableCursor(onSelect !== undefined);

  function handleClick(event: ThreeEvent<MouseEvent>) {
    if (!onSelect) return;
    event.stopPropagation();
    onSelect();
  }

  return (
    <group position={position} rotation-y={rotationY} scale={scale}>
      <mesh
        geometry={DECK_GEOMETRY}
        position-y={height / 2}
        scale-y={height}
        onClick={handleClick}
        onPointerOver={(event) => {
          if (!onSelect) return;
          event.stopPropagation();
          setCursor('pointer');
        }}
        onPointerOut={() => setCursor('auto')}
      >
        {/* Faces da caixa, na ordem do Three.js: +x, -x, +y (topo), -y, +z, -z. */}
        {EDGE_FACES.map((face) => (
          <meshStandardMaterial
            key={face}
            attach={`material-${face}`}
            color={edge}
            roughness={0.9}
            emissive={glowColor ?? '#000000'}
            emissiveIntensity={glowColor ? 0.9 : 0}
          />
        ))}
        <meshStandardMaterial attach="material-2" map={cardBackTexture(color)} roughness={0.8} />
      </mesh>
    </group>
  );
}
