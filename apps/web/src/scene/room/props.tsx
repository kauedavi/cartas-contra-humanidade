import type { Vec3 } from '../seating';
import { Block, glow } from './kit';

/**
 * Objetos pequenos que se repetem pelo quarto: latas de energético, controles e caixas de pizza.
 * `position` é o ponto do chão (ou da mesa) onde o objeto está apoiado.
 */

const CAN = { diameter: 0.075, height: 0.15 } as const;
/** Cores das latas inventadas: lata + faixa que "brilha" (o energético que dá choque). */
const CAN_FLAVORS = {
  raio: { body: '#1a1a1a', band: '#9cff57' },
  monstrinho: { body: '#0d2a6b', band: '#4dd2ff' },
  turbo: { body: '#b3122e', band: '#ffd000' },
} as const;
export type CanFlavor = keyof typeof CAN_FLAVORS;

/** Lata de energético em pé, ou deitada (`isTipped`, vazia, largada no chão). */
export function EnergyCan({
  position,
  flavor,
  isTipped = false,
  turn = 0,
}: {
  position: Vec3;
  flavor: CanFlavor;
  isTipped?: boolean;
  turn?: number;
}) {
  const colors = CAN_FLAVORS[flavor];
  const lift = isTipped ? CAN.diameter / 2 : CAN.height / 2;
  return (
    <group
      position={[position[0], position[1] + lift, position[2]]}
      rotation={[0, turn, isTipped ? Math.PI / 2 : 0]}
    >
      <Block shape="cylinder" size={[CAN.diameter, CAN.height, CAN.diameter]} color={colors.body} />
      <Block
        shape="cylinder"
        size={[CAN.diameter * 1.01, CAN.height * 0.3, CAN.diameter * 1.01]}
        material={glow(colors.band)}
      />
      <Block
        shape="cylinder"
        size={[CAN.diameter * 0.9, 0.01, CAN.diameter * 0.9]}
        position={[0, CAN.height / 2, 0]}
        color="#c8ccd4"
      />
    </group>
  );
}

const BUTTON_COLORS = ['#2ec27e', '#d62839', '#3a6df0', '#ffd000'] as const;

/** Controle de videogame largado no chão. */
export function GameController({
  position,
  turn,
  color,
}: {
  position: Vec3;
  turn: number;
  color: string;
}) {
  return (
    <group position={position} rotation-y={turn}>
      <Block shape="rounded" size={[0.17, 0.045, 0.09]} position={[0, 0.03, 0]} color={color} />
      {[-1, 1].map((side) => (
        <Block
          key={side}
          shape="sphere"
          size={[0.07, 0.05, 0.09]}
          position={[side * 0.075, 0.028, 0.035]}
          color={color}
        />
      ))}
      {BUTTON_COLORS.map((buttonColor, index) => (
        <Block
          key={buttonColor}
          shape="sphere"
          size={[0.016, 0.016, 0.016]}
          position={[0.045 + (index % 2) * 0.02, 0.055, -0.01 + Math.floor(index / 2) * 0.02]}
          color={buttonColor}
        />
      ))}
      <Block
        shape="cylinder"
        size={[0.025, 0.02, 0.025]}
        position={[-0.045, 0.06, 0]}
        color="#333333"
      />
    </group>
  );
}

const PIZZA_BOX = { size: 0.46, height: 0.055 } as const;
/** Giro de cada caixa da pilha: empilhadas sem cuidado nenhum. */
const STACK_TURNS = [0.1, -0.15, 0.32, 0.05, -0.28, 0.2, -0.05] as const;

/** Torre de caixas de pizza vazias. */
export function PizzaTower({ position }: { position: Vec3 }) {
  return (
    <group position={position}>
      {STACK_TURNS.map((turn, index) => (
        <group key={index} position-y={PIZZA_BOX.height * (index + 0.5)} rotation-y={turn}>
          <Block
            shape="rounded"
            size={[PIZZA_BOX.size, PIZZA_BOX.height, PIZZA_BOX.size]}
            color={index % 2 === 0 ? '#c8a26b' : '#bf955d'}
          />
          <Block
            shape="cylinder"
            size={[0.18, 0.004, 0.18]}
            position={[0, PIZZA_BOX.height / 2, 0]}
            color="#c0262d"
          />
        </group>
      ))}
      <PizzaSlice position={[0.05, PIZZA_BOX.height * STACK_TURNS.length + 0.006, 0.02]} />
    </group>
  );
}

/** Uma fatia esquecida em cima da pilha (ninguém sabe de quando). */
function PizzaSlice({ position }: { position: Vec3 }) {
  return (
    <group position={position} rotation-y={0.6}>
      <mesh rotation-x={-Math.PI / 2} castShadow>
        <circleGeometry args={[0.16, 16, -0.4, 0.8]} />
        <meshStandardMaterial color="#f2c14e" roughness={0.9} />
      </mesh>
      {[0.07, 0.12].map((distance) => (
        <Block
          key={distance}
          shape="cylinder"
          size={[0.035, 0.006, 0.035]}
          position={[distance, 0.003, distance * 0.15]}
          color="#b3261e"
        />
      ))}
    </group>
  );
}
