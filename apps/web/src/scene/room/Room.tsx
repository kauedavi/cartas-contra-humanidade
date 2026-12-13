import type { GraphicsProfile } from '@/shared/graphics';
import { usePrefersReducedMotion } from '@/shared/ui';
import { BeanBagCat } from './BeanBagCat';
import { BedCorner } from './BedCorner';
import { Clutter } from './Clutter';
import { GamerSetup } from './GamerSetup';
import { NightWindow } from './NightWindow';
import { Posters } from './Posters';
import { RoomLights } from './RoomLights';
import { RoomShell } from './RoomShell';
import { ToyShelf } from './ToyShelf';

const BACKGROUND_COLOR = '#1b1426';

export interface RoomProps {
  /** O que a qualidade gráfica escolhida liga ou desliga. */
  profile: GraphicsProfile;
  /**
   * Giro da sala em Y. Cada jogador se vê no ângulo 0 da mesa; girando a sala junto, o gato
   * fica atrás da mesma pessoa na tela de todo mundo.
   */
  rotationY?: number;
}

/**
 * O "quarto do viciado em jogos" (RV-05), montado em volta da mesa:
 * norte = setup gamer · leste = janela e prateleira · sul = cama e porta · oeste = pufe e pizza.
 * Tudo é feito em código (sem arquivos de modelo), no estilo cartoon dos bonecos.
 */
export function Room({ profile, rotationY = 0 }: RoomProps) {
  const isAnimated = !usePrefersReducedMotion();
  return (
    <>
      {/* `attach` prende na cena: estas duas linhas precisam ficar fora do grupo girado. */}
      <color attach="background" args={[BACKGROUND_COLOR]} />
      <fog attach="fog" args={[BACKGROUND_COLOR, 10, 24]} />
      <group rotation-y={rotationY}>
        <RoomShell />
        <RoomLights shadowMapSize={profile.shadowMapSize} />
        <GamerSetup isAnimated={isAnimated} hasAccentLights={profile.hasAccentLights} />
        <NightWindow hasMoonlight={profile.hasMoonlight} />
        <ToyShelf />
        <BedCorner hasAccentLights={profile.hasAccentLights} />
        <BeanBagCat isAnimated={isAnimated} />
        <Posters />
        <Clutter hasClutter={profile.hasClutter} />
      </group>
    </>
  );
}
