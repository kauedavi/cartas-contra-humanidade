import { LatheGeometry, SphereGeometry, Vector2 } from 'three';
import { FACE_SPAN, HEAD_RADIUS, HEAD_SCALE, HEAD_Y } from './dimensions';

/**
 * Perfil do peão (base, corpo afunilado, gola e pescoço), girado em torno do eixo Y.
 * Cada par é [raio, altura] em metros.
 */
const PROFILE: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.3, 0],
  [0.31, 0.04],
  [0.29, 0.08],
  [0.24, 0.11],
  [0.21, 0.16],
  [0.17, 0.35],
  [0.13, 0.6],
  [0.12, 0.74],
  [0.18, 0.78],
  [0.18, 0.82],
  [0.11, 0.86],
  [0.09, HEAD_Y - HEAD_RADIUS * HEAD_SCALE * 0.6],
  [0, HEAD_Y - HEAD_RADIUS * HEAD_SCALE * 0.6],
];

// Geometrias compartilhadas por todos os bonecos.
const BODY_GEOMETRY = new LatheGeometry(
  PROFILE.map(([radius, height]) => new Vector2(radius, height)),
  40,
);
export const HEAD_GEOMETRY = new SphereGeometry(HEAD_RADIUS, 40, 28);
/** Calota da frente da cabeça onde a textura do rosto é aplicada. */
export const FACE_GEOMETRY = new SphereGeometry(
  HEAD_RADIUS * 1.004,
  32,
  24,
  Math.PI / 2 - FACE_SPAN / 2,
  FACE_SPAN,
  Math.PI / 2 - FACE_SPAN / 2,
  FACE_SPAN,
);

interface PawnBodyProps {
  color: string;
  opacity: number;
}

/** Corpo do peão (base, tronco e pescoço), na cor da skin. A cabeça fica no `Avatar`. */
export function PawnBody({ color, opacity }: PawnBodyProps) {
  return (
    <mesh geometry={BODY_GEOMETRY}>
      <meshStandardMaterial
        color={color}
        roughness={0.45}
        transparent={opacity < 1}
        opacity={opacity}
      />
    </mesh>
  );
}
