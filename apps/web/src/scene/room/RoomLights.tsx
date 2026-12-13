import { DoubleSide } from 'three';
import { Block, glow } from './kit';
import { WALL_HEIGHT } from './roomLayout';
import { useShadowCasters } from './useShadowCasters';

const LAMP_COLOR = '#ffe2b8';
const SHADE_COLOR = '#8c2f39';
/** Altura da boca da cúpula: acima da cabeça dos bonecos, fora da visão em primeira pessoa. */
const SHADE_BOTTOM = 2.3;
const SHADE_HEIGHT = 0.3;
/** A luz cobre a mesa e os lugares; o resto do quarto fica na penumbra (clima de jogatina). */
const SPOT_ANGLE = 1.05;

interface RoomLightsProps {
  /** Resolução do mapa de sombras; `null` = sem sombras. */
  shadowMapSize: number | null;
}

/**
 * Iluminação base: a luz ambiente fraca do quarto e a luminária pendurada em cima da mesa,
 * a luz principal (e a única que faz sombra). As luzes coloridas ficam em cada canto.
 */
export function RoomLights({ shadowMapSize }: RoomLightsProps) {
  useShadowCasters(shadowMapSize !== null);
  return (
    <group>
      <hemisphereLight args={['#d9ccff', '#3a2d4d', 1.7]} />
      <HangingLamp />
      {/* Sem `target`, a luz aponta para a origem: o centro da mesa, bem embaixo dela. */}
      <spotLight
        position={[0, SHADE_BOTTOM + 0.05, 0]}
        color={LAMP_COLOR}
        intensity={28}
        angle={SPOT_ANGLE}
        penumbra={0.55}
        distance={8}
        castShadow={shadowMapSize !== null}
        shadow-mapSize={[shadowMapSize ?? 512, shadowMapSize ?? 512]}
        shadow-bias={-0.0004}
        shadow-camera-near={0.5}
        shadow-camera-far={6}
      />
      {/* Um pouco de luz para cima, para o teto não virar um buraco preto. */}
      <pointLight
        position={[0, SHADE_BOTTOM + SHADE_HEIGHT + 0.1, 0]}
        color={LAMP_COLOR}
        intensity={2}
        distance={3}
      />
    </group>
  );
}

/** Luminária pendurada no teto, com fio, cúpula e lâmpada. */
function HangingLamp() {
  const cableLength = WALL_HEIGHT - (SHADE_BOTTOM + SHADE_HEIGHT);
  return (
    <group>
      <Block
        shape="cylinder"
        size={[0.015, cableLength, 0.015]}
        position={[0, WALL_HEIGHT - cableLength / 2, 0]}
        color="#111111"
      />
      <mesh position-y={SHADE_BOTTOM + SHADE_HEIGHT / 2}>
        <cylinderGeometry args={[0.08, 0.32, SHADE_HEIGHT, 28, 1, true]} />
        <meshStandardMaterial color={SHADE_COLOR} roughness={0.5} side={DoubleSide} />
      </mesh>
      <Block
        shape="sphere"
        size={[0.12, 0.12, 0.12]}
        position={[0, SHADE_BOTTOM + 0.04, 0]}
        material={glow(LAMP_COLOR)}
      />
    </group>
  );
}
