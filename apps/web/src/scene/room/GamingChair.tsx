import { Block } from './kit';
import { FLOOR_SPOTS } from './roomLayout';

const SEAT_HEIGHT = 0.5;
const BLACK = '#1b1b22';
const ACCENT = '#e0245e';
const LEGS = 5;
const LEG_LENGTH = 0.3;
/** Afastada da mesa e virada de lado, como quem levantou correndo para jogar cartas. */
const CHAIR_TURN = 1.1;

/** Cadeira gamer puxada para o lado da mesa do PC (sem tapar os monitores). */
export function GamingChair() {
  const { chair } = FLOOR_SPOTS;
  return (
    <group position={[chair.x, 0, chair.z]} rotation-y={CHAIR_TURN}>
      {Array.from({ length: LEGS }, (_, index) => {
        const angle = (index / LEGS) * Math.PI * 2;
        return (
          <group key={angle} rotation-y={angle}>
            <Block
              size={[0.04, 0.04, LEG_LENGTH]}
              position={[0, 0.06, LEG_LENGTH / 2]}
              color={BLACK}
            />
            <Block
              shape="sphere"
              size={[0.05, 0.05, 0.05]}
              position={[0, 0.025, LEG_LENGTH]}
              color={BLACK}
            />
          </group>
        );
      })}
      <Block
        shape="cylinder"
        size={[0.05, SEAT_HEIGHT - 0.1, 0.05]}
        position={[0, SEAT_HEIGHT / 2, 0]}
        color="#555a66"
      />
      <Block
        shape="rounded"
        size={[0.56, 0.12, 0.52]}
        position={[0, SEAT_HEIGHT, 0]}
        color={BLACK}
      />
      <group position={[0, SEAT_HEIGHT + 0.05, 0.24]} rotation-x={0.12}>
        <Block shape="rounded" size={[0.54, 0.8, 0.1]} position={[0, 0.4, 0]} color={BLACK} />
        {/* Listras de "cadeira de corrida". */}
        {[-0.12, 0.12].map((x) => (
          <Block key={x} size={[0.07, 0.74, 0.01]} position={[x, 0.4, 0.052]} color={ACCENT} />
        ))}
        <Block shape="rounded" size={[0.3, 0.12, 0.1]} position={[0, 0.72, -0.08]} color={ACCENT} />
      </group>
    </group>
  );
}
