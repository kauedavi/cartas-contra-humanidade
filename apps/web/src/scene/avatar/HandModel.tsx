import { FINGER_GEOMETRY, PALM_GEOMETRY, THUMB_GEOMETRY } from './bodyGeometry';
import { SkinMaterial } from './SkinMaterial';

/** Três dedos de desenho animado ([x, y, inclinação]) + o polegar: quatro dedos ao todo. */
const FINGERS: readonly (readonly [number, number, number])[] = [
  [-0.032, 0.1, 0.22],
  [0, 0.11, 0],
  [0.032, 0.1, -0.22],
];
/** A palma começa um pouco acima do punho (o eixo Y da mão aponta para os dedos). */
const PALM_Y = 0.045;

interface HandModelProps {
  color: string;
  opacity: number;
}

/**
 * Mão de quatro dedos, com o punho na origem, os dedos para +Y e a palma virada para +Z.
 * A mão esquerda é a direita espelhada (quem usa aplica `scale-x={-1}`).
 */
export function HandModel({ color, opacity }: HandModelProps) {
  return (
    <group>
      <mesh geometry={PALM_GEOMETRY} position-y={PALM_Y} scale={[1, 1.05, 0.6]}>
        <SkinMaterial color={color} opacity={opacity} roughness={0.5} />
      </mesh>
      {FINGERS.map(([x, y, tilt]) => (
        <mesh key={x} geometry={FINGER_GEOMETRY} position={[x, y, 0]} rotation-z={tilt}>
          <SkinMaterial color={color} opacity={opacity} roughness={0.5} />
        </mesh>
      ))}
      <mesh geometry={THUMB_GEOMETRY} position={[0.058, 0.05, 0.015]} rotation-z={-1.1}>
        <SkinMaterial color={color} opacity={opacity} roughness={0.5} />
      </mesh>
    </group>
  );
}
