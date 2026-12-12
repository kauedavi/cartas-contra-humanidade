const ROOM_SIZE = 12;
const WALL_HEIGHT = 4;
const FLOOR_COLOR = '#4a3b5c';
const RUG_COLOR = '#7b2d5a';
const WALL_COLOR = '#2e2440';
const BACKGROUND_COLOR = '#1b1426';
const LAMP_COLOR = '#ffe2b8';
const RGB_COLOR = '#ff006e';

/**
 * Sala provisória: chão, tapete, paredes e luzes.
 * O "quarto do viciado em jogos" completo (RV-05) é a etapa 7.
 */
export function Room() {
  const half = ROOM_SIZE / 2;
  return (
    <group>
      <color attach="background" args={[BACKGROUND_COLOR]} />
      <fog attach="fog" args={[BACKGROUND_COLOR, 8, 18]} />

      <hemisphereLight args={['#c9b8ff', '#2a2038', 0.9]} />
      {/* Luminária em cima da mesa: a luz principal, quente, como num jogo de cartas de verdade. */}
      <pointLight position={[0, 3, 0]} intensity={18} distance={9} color={LAMP_COLOR} />
      {/* Luz RGB de "setup gamer" num canto, só para dar clima. */}
      <pointLight
        position={[-half + 1, 1.2, -half + 1]}
        intensity={6}
        distance={7}
        color={RGB_COLOR}
      />

      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[ROOM_SIZE, ROOM_SIZE]} />
        <meshStandardMaterial color={FLOOR_COLOR} roughness={0.9} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.005}>
        <circleGeometry args={[3.2, 48]} />
        <meshStandardMaterial color={RUG_COLOR} roughness={1} />
      </mesh>

      {[0, 1, 2, 3].map((side) => {
        const angle = (side * Math.PI) / 2;
        return (
          <mesh
            key={side}
            position={[Math.sin(angle) * -half, WALL_HEIGHT / 2, Math.cos(angle) * -half]}
            rotation-y={angle}
          >
            <planeGeometry args={[ROOM_SIZE, WALL_HEIGHT]} />
            <meshStandardMaterial color={WALL_COLOR} roughness={1} />
          </mesh>
        );
      })}
    </group>
  );
}
