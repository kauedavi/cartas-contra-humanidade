import { TABLE_HEIGHT } from '../seating';
import { EnergyCan, GameController, PizzaTower } from './props';
import { FLOOR_SPOTS } from './roomLayout';

const { desk, pizzaTower, floorCans, beanBagCans, windowCan, bedCan, controllerA, controllerB } =
  FLOOR_SPOTS;
/** A mesa do PC tem a mesma altura da mesa de jogo. */
const DESK_TOP = TABLE_HEIGHT;

/**
 * A bagunça do quarto: pilha de pizza (sempre aparece, é a cara do quarto) e, se a qualidade
 * permitir, as latas de energético e os controles largados pelo chão.
 */
export function Clutter({ hasClutter }: { hasClutter: boolean }) {
  return (
    <group>
      <PizzaTower position={[pizzaTower.x, 0, pizzaTower.z]} />
      {hasClutter && (
        <>
          <EnergyCan position={[desk.x + 0.85, DESK_TOP, desk.z + 0.15]} flavor="raio" />
          <EnergyCan position={[desk.x + 0.95, DESK_TOP, desk.z - 0.05]} flavor="turbo" />
          <EnergyCan
            position={[desk.x - 0.9, DESK_TOP, desk.z + 0.2]}
            flavor="monstrinho"
            isTipped
            turn={0.7}
          />
          <EnergyCan position={[floorCans.x, 0, floorCans.z]} flavor="raio" isTipped turn={1.2} />
          <EnergyCan position={[floorCans.x + 0.2, 0, floorCans.z - 0.1]} flavor="raio" />
          <EnergyCan
            position={[floorCans.x - 0.15, 0, floorCans.z + 0.15]}
            flavor="turbo"
            isTipped
            turn={-0.4}
          />
          <EnergyCan position={[beanBagCans.x, 0, beanBagCans.z]} flavor="monstrinho" />
          <EnergyCan
            position={[beanBagCans.x + 0.12, 0, beanBagCans.z + 0.1]}
            flavor="monstrinho"
            isTipped
            turn={2}
          />
          <EnergyCan position={[windowCan.x, 0, windowCan.z]} flavor="turbo" />
          <EnergyCan position={[bedCan.x, 0, bedCan.z]} flavor="raio" isTipped turn={0.3} />
          <GameController position={[controllerA.x, 0, controllerA.z]} turn={0.8} color="#1f1f26" />
          <GameController
            position={[controllerB.x, 0, controllerB.z]}
            turn={-2.1}
            color="#f0f0f0"
          />
        </>
      )}
    </group>
  );
}
