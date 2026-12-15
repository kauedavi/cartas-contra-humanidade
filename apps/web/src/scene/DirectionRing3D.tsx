import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { BufferGeometry, DoubleSide, Float32BufferAttribute, MathUtils, type Group } from 'three';
import { TABLE_HEIGHT } from './seating';

/** Setas em volta da mesa e a que distância da borda elas ficam (proporção do raio). */
const ARROW_COUNT = 12;
const RING_DISTANCE = 0.86;
/** Voltas por segundo no giro normal e quanto o giro acelera logo depois de inverter. */
const BASE_SPEED = 0.06;
const REVERSE_BOOST = 12;
const BOOST_DECAY = 2.2;
const FLIP_SPEED = 5;
/** Levanta as setas um tiquinho acima do feltro, para não "piscar". */
const FELT_GAP = 0.003;

/** Seta deitada (triângulo com entalhe), apontando para +X. */
const ARROW_GEOMETRY = (() => {
  const geometry = new BufferGeometry();
  // prettier-ignore
  const vertices = [
    0.07, 0, 0,   -0.05, 0, -0.05,   -0.02, 0, 0,
    0.07, 0, 0,   -0.02, 0, 0,       -0.05, 0, 0.05,
  ];
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
})();

interface DirectionRing3DProps {
  /** Raio do tampo da mesa. */
  radius: number;
  /** 1 = horário (visto de cima), -1 = anti-horário. */
  direction: 1 | -1;
  /** Cor das setas (ex.: a cor atual do jogo). */
  color: string;
}

/**
 * Setas neon girando em volta da mesa no sentido do jogo (RUV-5). Ao inverter, as setas
 * "viram do avesso" e o anel dá um giro rápido antes de voltar ao ritmo normal.
 */
export function DirectionRing3D({ radius, direction, color }: DirectionRing3DProps) {
  const spinner = useRef<Group>(null);
  const mirror = useRef<Group>(null);
  const boost = useRef(0);
  const lastDirection = useRef(direction);

  useFrame((_, delta) => {
    if (!spinner.current || !mirror.current) return;
    if (lastDirection.current !== direction) {
      lastDirection.current = direction;
      boost.current = REVERSE_BOOST;
    }
    boost.current = MathUtils.damp(boost.current, 0, BOOST_DECAY, delta);
    // Girar o ângulo para menos é o sentido horário visto de cima.
    const turnsPerSecond = BASE_SPEED * (1 + boost.current);
    spinner.current.rotation.y -= direction * turnsPerSecond * Math.PI * 2 * delta;
    // Espelhar no eixo X troca o sentido das setas: passando por 0, elas "viram".
    const scale = MathUtils.damp(mirror.current.scale.x, direction, FLIP_SPEED, delta);
    mirror.current.scale.x = scale;
  });

  return (
    <group ref={spinner} position-y={TABLE_HEIGHT + FELT_GAP}>
      <group ref={mirror} scale-x={direction}>
        {Array.from({ length: ARROW_COUNT }, (_, index) => {
          const angle = (index / ARROW_COUNT) * Math.PI * 2;
          const distance = radius * RING_DISTANCE;
          return (
            <mesh
              key={index}
              geometry={ARROW_GEOMETRY}
              position={[Math.sin(angle) * distance, 0, Math.cos(angle) * distance]}
              // A ponta (+X) fica na tangente, no sentido horário visto de cima.
              rotation-y={angle + Math.PI}
            >
              <meshBasicMaterial
                color={color}
                toneMapped={false}
                transparent
                opacity={0.85}
                side={DoubleSide}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}
