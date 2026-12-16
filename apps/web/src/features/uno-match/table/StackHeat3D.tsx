import { GlitchCount3D, StackFlame3D, TABLE_HEIGHT, sunColorHex, type Vec3 } from '@/scene';
import type { HeatTier, QuakeLevel, StackHeat } from '../stackHeat';
import { DISCARD_POINT } from './unoTableLayout';

/**
 * Cores e força de cada nível da chama: fogo comum, ciano forte, roxo e vermelho.
 * O fogo comum e o vermelho são os mesmos `--color-heat-*` de `tokens.css` (telas 2D).
 */
interface HeatLook {
  readonly flame: string;
  readonly core: string;
  readonly text: string;
  /** Acima de 1, o miolo da chama estoura para o claro. */
  readonly intensity: number;
  /** De 0 a 1: quanto o número falha. */
  readonly glitch: number;
}

const HEAT_LOOKS: Readonly<Record<HeatTier, HeatLook>> = {
  ember: { flame: '#ff6a00', core: '#ffd27a', text: '#ffb627', intensity: 1.1, glitch: 0.25 },
  cyan: {
    flame: sunColorHex('cyan'),
    core: '#e6fdff',
    text: sunColorHex('cyan'),
    intensity: 1.7,
    glitch: 0.45,
  },
  // Um roxo mais claro que o das cartas: o feltro da mesa também é roxo.
  purple: { flame: '#c77dff', core: '#f6eaff', text: '#c77dff', intensity: 1.8, glitch: 0.7 },
  red: { flame: '#ff1e1e', core: '#ffd6c8', text: '#ff3b30', intensity: 1.9, glitch: 1 },
};

/** Força do tremor da casa (metros) em cada nível. */
export const QUAKE_AMPLITUDE: Readonly<Record<QuakeLevel, number>> = {
  none: 0,
  light: 0.006,
  strong: 0.018,
};

/** A chama nasce em cima da pilha de descarte. */
const FLAME_POINT: Vec3 = [DISCARD_POINT[0], TABLE_HEIGHT + 0.02, DISCARD_POINT[2]];
/**
 * O número fica logo acima das cartas e a chama sobe por trás dele. Mais alto, ele tapa o rosto
 * de quem está do outro lado da mesa (justo quem pode estar desesperado).
 */
const COUNT_POINT: Vec3 = [DISCARD_POINT[0], TABLE_HEIGHT + 0.1, DISCARD_POINT[2]];
const COUNT_HEIGHT = 0.14;

interface StackHeat3DProps {
  /** O acúmulo em andamento, ou `null` (a chama apaga aos poucos). */
  heat: StackHeat | null;
  isAnimated: boolean;
}

/**
 * Acúmulo de +2/+4 na mesa 3D: a chama em cima do descarte, mais forte a cada carta, e o total
 * acumulado em cima das cartas, com efeito de glitch.
 */
export function StackHeat3D({ heat, isAnimated }: StackHeat3DProps) {
  const look = HEAT_LOOKS[heat?.tier ?? 'ember'];
  return (
    <>
      <StackFlame3D
        position={FLAME_POINT}
        color={look.flame}
        coreColor={look.core}
        strength={heat?.strength ?? 0}
        intensity={look.intensity}
        isAnimated={isAnimated}
      />
      {heat && (
        <GlitchCount3D
          text={`+${heat.amount}`}
          color={look.text}
          glitch={look.glitch}
          position={COUNT_POINT}
          height={COUNT_HEIGHT}
          isAnimated={isAnimated}
        />
      )}
    </>
  );
}
