import { Block, glow } from './kit';
import { WALL_SPOTS } from './roomLayout';

const SHELF = { length: 1.4, depth: 0.26, thickness: 0.03, gap: 0.5 } as const;
const WOOD = '#7a4e33';
/** Mini feijões de coleção (os próprios jogadores em versão boneco de prateleira). */
const MINI_BEANS = ['#ff5fa2', '#4dd2ff', '#9cff57', '#ffd000'] as const;

/** Prateleira de bonecos na parede leste: mini feijões, robô, troféu e uma espada. */
export function ToyShelf() {
  const { position, rotationY } = WALL_SPOTS.shelf;
  const boardZ = SHELF.depth / 2;
  return (
    <group position={position} rotation-y={rotationY}>
      {[0, SHELF.gap].map((y) => (
        <group key={y} position-y={y}>
          <Block
            size={[SHELF.length, SHELF.thickness, SHELF.depth]}
            position={[0, 0, boardZ]}
            color={WOOD}
          />
          {[-0.55, 0.55].map((x) => (
            <Block key={x} size={[0.03, 0.12, 0.14]} position={[x, -0.07, 0.07]} color="#333333" />
          ))}
        </group>
      ))}
      <group position={[-0.5, SHELF.thickness / 2, boardZ]}>
        {MINI_BEANS.map((color, index) => (
          <MiniBean key={color} color={color} x={index * 0.16} />
        ))}
      </group>
      <Robot x={0.45} />
      <group position={[0, SHELF.gap + SHELF.thickness / 2, boardZ]}>
        <Trophy x={-0.45} />
        <Block
          size={[0.5, 0.025, 0.06]}
          position={[0.05, 0.08, 0]}
          rotation={[0, 0, 0.2]}
          color="#c8ccd4"
        />
        <Block
          size={[0.03, 0.12, 0.04]}
          position={[-0.17, 0.03, 0]}
          rotation={[0, 0, 0.2]}
          color="#5a3a24"
        />
        <Block
          shape="rounded"
          size={[0.2, 0.28, 0.06]}
          position={[0.45, 0.14, -0.04]}
          rotation={[-0.1, 0, 0]}
          color="#2a1f45"
        />
        <Block
          size={[0.14, 0.14, 0.005]}
          position={[0.45, 0.16, -0.005]}
          rotation={[-0.1, 0, 0]}
          material={glow('#ff006e')}
        />
      </group>
    </group>
  );
}

function MiniBean({ color, x }: { color: string; x: number }) {
  return (
    <group position-x={x}>
      <Block shape="sphere" size={[0.09, 0.14, 0.09]} position={[0, 0.07, 0]} color={color} />
      <Block shape="sphere" size={[0.075, 0.075, 0.075]} position={[0, 0.15, 0]} color={color} />
      <Block size={[0.05, 0.02, 0.005]} position={[0, 0.155, 0.037]} color="#111111" />
    </group>
  );
}

function Robot({ x }: { x: number }) {
  return (
    <group position={[x, SHELF.thickness / 2, SHELF.depth / 2]}>
      <Block size={[0.12, 0.14, 0.08]} position={[0, 0.09, 0]} color="#9aa3b5" />
      <Block size={[0.1, 0.08, 0.08]} position={[0, 0.2, 0]} color="#c3cad8" />
      {[-0.025, 0.025].map((eyeX) => (
        <Block
          key={eyeX}
          shape="sphere"
          size={[0.02, 0.02, 0.01]}
          position={[eyeX, 0.21, 0.04]}
          material={glow('#4dd2ff')}
        />
      ))}
      <Block shape="cylinder" size={[0.008, 0.06, 0.008]} position={[0, 0.27, 0]} color="#555555" />
      <Block
        shape="sphere"
        size={[0.02, 0.02, 0.02]}
        position={[0, 0.3, 0]}
        material={glow('#ff3b3b')}
      />
    </group>
  );
}

function Trophy({ x }: { x: number }) {
  const gold = '#e8b931';
  return (
    <group position-x={x}>
      <Block size={[0.1, 0.04, 0.1]} position={[0, 0.02, 0]} color="#3a2a1a" />
      <Block shape="cylinder" size={[0.025, 0.08, 0.025]} position={[0, 0.08, 0]} color={gold} />
      <Block shape="cylinder" size={[0.1, 0.1, 0.1]} position={[0, 0.17, 0]} color={gold} />
    </group>
  );
}
