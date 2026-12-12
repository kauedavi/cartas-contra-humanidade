import type { ExpressionId, Skin } from '@cah/customization';
import { useFrame } from '@react-three/fiber';
import { useState } from 'react';
import { Arms } from './Arms';
import { BeanBody } from './BeanBody';
import { Head } from './Head';
import { HeldCards } from './HeldCards';
import { createAvatarRig } from './rig/avatarRig';
import type { AvatarPlace } from './rig/idleActions';
import { rigTargets, type AvatarLive, type RigInput } from './rig/rigTargets';

export interface AvatarProps {
  skin: Skin;
  /** Expressão atual (muda com os eventos do jogo; o padrão vem da skin). */
  expression: ExpressionId;
  /** Em pé (lobby, editor) ou à mesa da partida. */
  place?: AvatarPlace;
  isCelebrating?: boolean;
  /** Cartas na mão do jogador (aparecem só o verso, na mão ou na mesa). */
  cardCount?: number;
  /**
   * O que o jogador está fazendo (olhar, mãos, carta em foco), lido a cada quadro,
   * sem re-renderizar. Sem isso, o boneco olha para a frente e larga as cartas na mesa.
   */
  readLive?: () => AvatarLive | null;
  /** Semente das ações à toa: bonecos diferentes fazem coisas diferentes. */
  seed?: number;
  /** Faz coisas à toa (coçar a cabeça, se espreguiçar...). Falso = só respira. */
  isFidgeting?: boolean;
  /** Meio transparente (ex.: jogador desconectado). */
  isDimmed?: boolean;
}

const DIMMED_OPACITY = 0.35;

/**
 * O boneco completo: corpo de feijão na cor da skin, cabeça com rosto, chapéu e acessório,
 * braços finos com mãos de quatro dedos e, à mesa, as cartas dele. A frente aponta para +Z.
 * A animação (olhar, mãos, ações à toa) é calculada pelo rig e só mexe em refs.
 */
export function Avatar({
  skin,
  expression,
  place = 'standing',
  isCelebrating = false,
  cardCount = 0,
  readLive,
  seed = 0,
  isFidgeting = true,
  isDimmed = false,
}: AvatarProps) {
  const opacity = isDimmed ? DIMMED_OPACITY : 1;
  const hasCards = place === 'table' && cardCount > 0;
  const inputAt = (time: number): RigInput => ({
    place,
    isCelebrating,
    live: readLive?.() ?? null,
    hasCards,
    isFidgeting,
    time,
    seed,
  });
  const [rig] = useState(() => createAvatarRig(rigTargets(inputAt(0))));

  useFrame(({ clock }, delta) => {
    rig.step(rigTargets(inputAt(clock.elapsedTime)), delta);
  });

  return (
    <group>
      <BeanBody color={skin.bodyColor} opacity={opacity} />
      <Head skin={skin} expression={expression} opacity={opacity} rig={rig} />
      <Arms rig={rig} armColor={skin.bodyColor} handColor={skin.handColor} opacity={opacity} />
      {hasCards && (
        <HeldCards rig={rig} count={cardCount} readHover={() => readLive?.()?.hover ?? null} />
      )}
    </group>
  );
}
