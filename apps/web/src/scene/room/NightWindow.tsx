import { Block, matte } from './kit';
import { WALL_SPOTS } from './roomLayout';
import { nightViewTexture } from './surfaceArt';

const WINDOW = { width: 1.7, height: 1.4, frame: 0.07 } as const;
const FRAME_COLOR = '#e8e2d6';
const CURTAIN_COLOR = '#1c1830';
const FOLD_WIDTH = 0.16;
/** Um pouco abaixo de 1: a vista fica mais escura que uma luz de verdade (é noite). */
const VIEW_TINT = '#b8b8d8';
const MOON_COLOR = '#9fb4ff';

/**
 * Janela na parede leste, com a noite lá fora e a cortina blackout meio aberta
 * (uma banda fechando parte do vidro, a outra amontoada no canto).
 * Na qualidade alta, o luar entra pela janela e ilumina a mesa.
 */
export function NightWindow({ hasMoonlight }: { hasMoonlight: boolean }) {
  const { position, rotationY } = WALL_SPOTS.window;
  const halfWidth = WINDOW.width / 2;
  const halfHeight = WINDOW.height / 2;
  return (
    <group position={position} rotation-y={rotationY}>
      <mesh position-z={0.005}>
        <planeGeometry args={[WINDOW.width, WINDOW.height]} />
        <meshBasicMaterial map={nightViewTexture()} color={VIEW_TINT} toneMapped={false} />
      </mesh>
      {/* Moldura e a cruz do meio. */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <Block
            size={[WINDOW.width + WINDOW.frame * 2, WINDOW.frame, 0.08]}
            position={[0, side * halfHeight, 0.04]}
            color={FRAME_COLOR}
          />
          <Block
            size={[WINDOW.frame, WINDOW.height, 0.08]}
            position={[side * halfWidth, 0, 0.04]}
            color={FRAME_COLOR}
          />
        </group>
      ))}
      <Block size={[0.04, WINDOW.height, 0.05]} position={[0, 0, 0.03]} color={FRAME_COLOR} />
      <Block size={[WINDOW.width, 0.04, 0.05]} position={[0, 0.1, 0.03]} color={FRAME_COLOR} />
      <Block
        size={[WINDOW.width + 0.3, 0.05, 0.2]}
        position={[0, -halfHeight - 0.05, 0.1]}
        color={FRAME_COLOR}
      />

      <Block
        shape="cylinder"
        size={[0.03, WINDOW.width + 0.8, 0.03]}
        position={[0, halfHeight + 0.25, 0.18]}
        rotation={[0, 0, Math.PI / 2]}
        color="#333333"
      />
      <Curtain folds={5} x={-halfWidth + 0.1} spread={1} />
      <Curtain folds={4} x={halfWidth + 0.25} spread={0.45} />

      {hasMoonlight && (
        // Sem `target`, a luz mira o centro da mesa (a origem): o luar cai em cima do jogo.
        <spotLight
          position={[0, 0.6, -1.5]}
          color={MOON_COLOR}
          intensity={30}
          angle={0.5}
          penumbra={0.8}
          distance={12}
        />
      )}
    </group>
  );
}

/** Banda de cortina: dobras verticais lado a lado; `spread` < 1 = cortina amontoada. */
function Curtain({ folds, x, spread }: { folds: number; x: number; spread: number }) {
  const height = WINDOW.height + 0.55;
  const material = matte(CURTAIN_COLOR, 1);
  return (
    <group position={[x, 0.05, 0.16]}>
      {Array.from({ length: folds }, (_, index) => (
        <Block
          key={index}
          shape="cylinder"
          size={[FOLD_WIDTH, height, 0.09]}
          position={[index * FOLD_WIDTH * spread * 0.85, 0, (index % 2) * 0.03]}
          material={material}
        />
      ))}
    </group>
  );
}
