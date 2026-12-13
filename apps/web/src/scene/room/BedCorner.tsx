import { DoubleSide } from 'three';
import { Block, glow } from './kit';
import { FLOOR_SPOTS } from './roomLayout';

const { bed, clothes, floorLamp } = FLOOR_SPOTS;
const LAMP_LIGHT = '#ffcf8a';
const LAMP_HEIGHT = 1.6;
/** Roupas jogadas no chão: cor, tamanho e giro de cada peça da pilha. */
const CLOTHES = [
  { color: '#3a6df0', size: [0.6, 0.06, 0.4], at: [0, 0.03, 0], turn: 0.3 },
  { color: '#d62839', size: [0.45, 0.07, 0.35], at: [0.12, 0.09, 0.05], turn: -0.5 },
  { color: '#2b2b2b', size: [0.5, 0.05, 0.25], at: [-0.1, 0.13, -0.04], turn: 1.1 },
  { color: '#f5f0ff', size: [0.14, 0.04, 0.28], at: [0.45, 0.02, 0.2], turn: 0.8 },
] as const;

/** Parede sul: cama bagunçada, a pilha de roupa no chão e o abajur no canto. */
export function BedCorner({ hasAccentLights }: { hasAccentLights: boolean }) {
  return (
    <group>
      <group position={[bed.x, 0, bed.z]}>
        <Block
          size={[bed.halfX * 2, 0.28, bed.halfZ * 2]}
          position={[0, 0.14, 0]}
          color="#5e3d28"
        />
        <Block
          shape="rounded"
          size={[bed.halfX * 1.95, 0.2, bed.halfZ * 1.9]}
          position={[0, 0.36, 0]}
          color="#e9e4f2"
        />
        <Block
          shape="rounded"
          size={[bed.halfX * 1.3, 0.14, bed.halfZ * 2]}
          position={[-0.3, 0.5, 0.04]}
          rotation={[0, 0.08, 0.04]}
          color="#6d4bc2"
        />
        <Block
          shape="rounded"
          size={[0.38, 0.14, 0.62]}
          position={[bed.halfX - 0.3, 0.52, 0]}
          rotation={[0, 0.2, 0]}
          color="#ffffff"
        />
        <Block size={[0.08, 0.8, bed.halfZ * 2]} position={[bed.halfX, 0.4, 0]} color="#5e3d28" />
      </group>
      <group position={[clothes.x, 0, clothes.z]}>
        {CLOTHES.map((piece) => (
          <Block
            key={piece.color}
            shape="rounded"
            size={piece.size}
            position={piece.at}
            rotation={[0, piece.turn, 0]}
            color={piece.color}
          />
        ))}
      </group>
      <group position={[floorLamp.x, 0, floorLamp.z]}>
        <Block shape="cylinder" size={[0.3, 0.04, 0.3]} position={[0, 0.02, 0]} color="#222222" />
        <Block
          shape="cylinder"
          size={[0.03, LAMP_HEIGHT, 0.03]}
          position={[0, LAMP_HEIGHT / 2, 0]}
          color="#222222"
        />
        <mesh position-y={LAMP_HEIGHT} castShadow>
          <cylinderGeometry args={[0.14, 0.24, 0.3, 20, 1, true]} />
          <meshStandardMaterial
            color="#f4e3c1"
            emissive={LAMP_LIGHT}
            emissiveIntensity={0.6}
            side={DoubleSide}
          />
        </mesh>
        <Block
          shape="sphere"
          size={[0.1, 0.1, 0.1]}
          position={[0, LAMP_HEIGHT - 0.05, 0]}
          material={glow(LAMP_LIGHT)}
        />
        {hasAccentLights && (
          <pointLight
            position-y={LAMP_HEIGHT - 0.1}
            color={LAMP_LIGHT}
            intensity={5}
            distance={4}
          />
        )}
      </group>
    </group>
  );
}
