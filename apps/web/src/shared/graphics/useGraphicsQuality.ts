import { useSyncExternalStore } from 'react';
import type { GraphicsQuality } from './graphicsQuality';
import { getGraphicsQuality, subscribeGraphicsQuality } from './graphicsStore';

/** Qualidade gráfica atual (re-renderiza quando o jogador troca). */
export function useGraphicsQuality(): GraphicsQuality {
  return useSyncExternalStore(subscribeGraphicsQuality, getGraphicsQuality);
}
