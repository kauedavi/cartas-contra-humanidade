import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { MathUtils, RingGeometry, type Group, type MeshBasicMaterial } from 'three';
import { SEAT_GAP, TABLE_HEIGHT } from './seating';

/** Anel no chão em volta da cadeira. */
const FLOOR_RING_GEOMETRY = new RingGeometry(0.34, 0.42, 48);
/** Abertura (rad) do trecho iluminado da borda da mesa, na frente do lugar. */
const RIM_ARC = 0.55;
/** O trecho iluminado vai desta fração do raio até a borda. */
const RIM_INNER = 0.9;
const RIM_OUTER = 0.995;
/** Quão rápido o marcador desliza até o próximo lugar. */
const GLIDE_SPEED = 5;
const PULSE_SPEED = 4;
/** Distâncias acima do chão e do feltro, para não "piscar". */
const FLOOR_GAP = 0.015;
const FELT_GAP = 0.004;

interface TurnMarker3DProps {
  /** Ângulo do lugar de quem joga agora. */
  angle: number;
  /** Raio do tampo da mesa. */
  radius: number;
  color: string;
}

/**
 * Marcador da vez (RUV-5): a borda da mesa acende na frente de quem joga e um anel de luz
 * aparece no chão em volta da cadeira. Quando a vez passa, os dois deslizam em volta da mesa
 * até o próximo lugar, pelo caminho mais curto.
 */
export function TurnMarker3D({ angle, radius, color }: TurnMarker3DProps) {
  const orbit = useRef<Group>(null);
  const rim = useRef<MeshBasicMaterial>(null);
  // O trecho é desenhado em volta do ângulo -π/2 do plano XY, que vira +Z depois de deitado.
  const rimGeometry = useMemo(
    () =>
      new RingGeometry(
        radius * RIM_INNER,
        radius * RIM_OUTER,
        24,
        1,
        -Math.PI / 2 - RIM_ARC / 2,
        RIM_ARC,
      ),
    [radius],
  );
  useEffect(() => () => rimGeometry.dispose(), [rimGeometry]);

  useFrame(({ clock }, delta) => {
    if (!orbit.current) return;
    const current = orbit.current.rotation.y;
    // Caminho mais curto: o alvo é o ângulo mais perto do atual (somando voltas inteiras).
    const turns = Math.round((current - angle) / (Math.PI * 2));
    orbit.current.rotation.y = MathUtils.damp(
      current,
      angle + turns * Math.PI * 2,
      GLIDE_SPEED,
      delta,
    );
    if (rim.current) rim.current.opacity = 0.7 + Math.sin(clock.elapsedTime * PULSE_SPEED) * 0.2;
  });

  return (
    <group ref={orbit} rotation-y={angle}>
      <mesh geometry={rimGeometry} position-y={TABLE_HEIGHT + FELT_GAP} rotation-x={-Math.PI / 2}>
        <meshBasicMaterial ref={rim} color={color} toneMapped={false} transparent opacity={0.8} />
      </mesh>
      <mesh
        geometry={FLOOR_RING_GEOMETRY}
        position={[0, FLOOR_GAP, radius + SEAT_GAP]}
        rotation-x={-Math.PI / 2}
      >
        <meshBasicMaterial color={color} toneMapped={false} transparent opacity={0.9} />
      </mesh>
    </group>
  );
}
