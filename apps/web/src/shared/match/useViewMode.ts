import { useState } from 'react';
import { isWebGLAvailable } from '@/shared/graphics';

/** Como a partida aparece: mesa 3D ou a interface 2D (mais leve, para PCs fracos). */
export type ViewMode = '3d' | '2d';

const VIEW_MODE_KEY = 'cah:view-mode';

function readSavedMode(): ViewMode {
  return localStorage.getItem(VIEW_MODE_KEY) === '2d' ? '2d' : '3d';
}

/**
 * Modo de visualização escolhido pelo jogador (salvo no navegador).
 * Sem WebGL, fica sempre em 2D e `canToggle` é falso.
 */
export function useViewMode() {
  const [canUse3D] = useState(isWebGLAvailable);
  const [saved, setSaved] = useState(readSavedMode);
  const mode: ViewMode = canUse3D ? saved : '2d';

  function toggle() {
    const next: ViewMode = mode === '3d' ? '2d' : '3d';
    localStorage.setItem(VIEW_MODE_KEY, next);
    setSaved(next);
  }

  return { mode, canToggle: canUse3D, toggle };
}
