import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import { Mesh, type Material } from 'three';

/** De quanto em quanto tempo procurar peças novas (chapéu trocado, carta nova na mesa...). */
const REFRESH_SECONDS = 1;

/**
 * Marca `userData` de peças grandes que só recebem sombra (chão, paredes, teto): fazer sombra
 * com elas só gastaria tempo e criaria manchas.
 */
export const NO_SHADOW_CAST = { castsNoShadow: true } as const;

/**
 * Com as sombras ligadas, faz os bonecos, as cartas e tudo o que é opaco lançar sombra.
 * Os bonecos e as cartas não sabem nada de sombras (nem precisam): de vez em quando
 * esta função percorre a cena e liga a sombra de quem ainda não tem.
 */
export function useShadowCasters(isEnabled: boolean): void {
  const scene = useThree((state) => state.scene);
  const lastRefresh = useRef(Number.NEGATIVE_INFINITY);

  useFrame(({ clock }) => {
    if (!isEnabled || clock.elapsedTime - lastRefresh.current < REFRESH_SECONDS) return;
    lastRefresh.current = clock.elapsedTime;
    scene.traverse((object) => {
      if (!(object instanceof Mesh) || object.castShadow) return;
      if (object.userData.castsNoShadow === true || !isOpaque(object.material)) return;
      object.castShadow = true;
    });
  });
}

/** Peças transparentes (balões, rosto do jogador que caiu) não fazem sombra. */
function isOpaque(material: Material | Material[]): boolean {
  return !Array.isArray(material) && !material.transparent;
}
