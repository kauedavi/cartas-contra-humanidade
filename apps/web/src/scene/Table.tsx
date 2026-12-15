import { TABLE_HEIGHT } from './seating';

const TOP_THICKNESS = 0.06;
const LEG_RADIUS = 0.12;
const FOOT_RADIUS = 0.45;
const WOOD_COLOR = '#8a5a3c';
const FELT_COLOR = '#2f6b4f';

/**
 * Mesa redonda com feltro (verde por padrão): o tampo fica em `TABLE_HEIGHT` e o raio acompanha
 * os lugares.
 */
export function Table({ radius, feltColor = FELT_COLOR }: { radius: number; feltColor?: string }) {
  return (
    <group>
      <mesh position-y={TABLE_HEIGHT - TOP_THICKNESS / 2} receiveShadow>
        <cylinderGeometry args={[radius + 0.08, radius + 0.08, TOP_THICKNESS, 64]} />
        <meshStandardMaterial color={WOOD_COLOR} roughness={0.6} />
      </mesh>
      {/* O feltro fica um tiquinho acima da madeira, para não "piscar" (z-fighting). */}
      <mesh position-y={TABLE_HEIGHT + 0.001} rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[radius, 64]} />
        <meshStandardMaterial color={feltColor} roughness={0.95} />
      </mesh>
      <mesh position-y={TABLE_HEIGHT / 2}>
        <cylinderGeometry args={[LEG_RADIUS, LEG_RADIUS, TABLE_HEIGHT, 16]} />
        <meshStandardMaterial color={WOOD_COLOR} roughness={0.6} />
      </mesh>
      <mesh position-y={0.02}>
        <cylinderGeometry args={[FOOT_RADIUS, FOOT_RADIUS, 0.04, 32]} />
        <meshStandardMaterial color={WOOD_COLOR} roughness={0.6} />
      </mesh>
    </group>
  );
}
