import { Block, matte } from './kit';
import { ROOM_HALF, WALL_HEIGHT, WALL_SPOTS } from './roomLayout';
import { floorTexture, rugTexture } from './surfaceArt';
import { NO_SHADOW_CAST } from './useShadowCasters';

const ROOM_SIZE = ROOM_HALF * 2;
const WALL_COLOR = '#4b3c6e';
/** Faixa de baixo da parede, mais escura (onde a sujeira aparece primeiro). */
const WAINSCOT_COLOR = '#3a2d57';
const WAINSCOT_HEIGHT = 1;
const BASEBOARD_COLOR = '#1d1630';
const CEILING_COLOR = '#2e2442';
const DOOR_COLOR = '#8a5a3c';
const RUG_RADIUS = 3.4;
/** Tacos que cabem de parede a parede (cada repetição da textura tem 8 fileiras). */
const FLOOR_REPEAT = 4;

/** As quatro paredes: giro em Y para a frente apontar para dentro da sala. */
const WALLS = [0, Math.PI / 2, Math.PI, -Math.PI / 2] as const;

/** Chão de tacos, tapete com mancha, paredes, rodapé, teto e porta. */
export function RoomShell() {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow userData={NO_SHADOW_CAST}>
        <planeGeometry args={[ROOM_SIZE, ROOM_SIZE]} />
        <meshStandardMaterial map={floorTexture(FLOOR_REPEAT)} roughness={0.75} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.005} receiveShadow userData={NO_SHADOW_CAST}>
        <circleGeometry args={[RUG_RADIUS, 64]} />
        <meshStandardMaterial map={rugTexture()} roughness={1} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position-y={WALL_HEIGHT} userData={NO_SHADOW_CAST}>
        <planeGeometry args={[ROOM_SIZE, ROOM_SIZE]} />
        <meshStandardMaterial color={CEILING_COLOR} roughness={1} />
      </mesh>
      {WALLS.map((rotationY) => (
        <group key={rotationY} rotation-y={rotationY}>
          <Wall />
        </group>
      ))}
      <Door />
    </group>
  );
}

/** Uma parede, desenhada como a do norte (−Z) e girada para o lugar. */
function Wall() {
  return (
    <group position-z={-ROOM_HALF}>
      <mesh
        position-y={WALL_HEIGHT / 2}
        receiveShadow
        userData={NO_SHADOW_CAST}
        material={matte(WALL_COLOR, 1)}
      >
        <planeGeometry args={[ROOM_SIZE, WALL_HEIGHT]} />
      </mesh>
      <mesh
        position={[0, WAINSCOT_HEIGHT / 2, 0.01]}
        receiveShadow
        userData={NO_SHADOW_CAST}
        material={matte(WAINSCOT_COLOR, 1)}
      >
        <planeGeometry args={[ROOM_SIZE, WAINSCOT_HEIGHT]} />
      </mesh>
      <Block size={[ROOM_SIZE, 0.12, 0.04]} position={[0, 0.06, 0.02]} color={BASEBOARD_COLOR} />
    </group>
  );
}

const DOOR = { width: 0.95, height: 2.1, frame: 0.08 } as const;

/** Porta fechada (com um aviso de "não perturbe" pendurado). */
function Door() {
  const { position, rotationY } = WALL_SPOTS.door;
  return (
    <group position={position} rotation-y={rotationY}>
      <Block
        size={[DOOR.width + DOOR.frame * 2, DOOR.height + DOOR.frame, 0.05]}
        position={[0, (DOOR.height + DOOR.frame) / 2, 0.01]}
        color="#5e3d28"
      />
      <Block
        size={[DOOR.width, DOOR.height, 0.06]}
        position={[0, DOOR.height / 2, 0.03]}
        color={DOOR_COLOR}
      />
      <Block shape="sphere" size={[0.07, 0.07, 0.07]} position={[0.36, 1, 0.09]} color="#d9b45a" />
      <Block
        size={[0.22, 0.32, 0.01]}
        position={[0.36, 1.25, 0.065]}
        rotation={[0, 0, 0.08]}
        color="#ff006e"
      />
      {/* Almofadas da porta: dois relevos retangulares. */}
      {[0.55, 1.5].map((y) => (
        <Block
          key={y}
          size={[DOOR.width * 0.7, 0.6, 0.02]}
          position={[0, y, 0.065]}
          color="#7a4e33"
        />
      ))}
    </group>
  );
}
