import type { HatId } from '@cah/customization';
import type { PartsModelSpec } from '../parts';
import { CLASSIC_HATS } from './classicHats';
import { COSTUME_HATS } from './costumeHats';
import { SILLY_HATS } from './sillyHats';

/**
 * Desenho de cada chapéu do catálogo. O tipo obriga a ter TODOS os chapéus:
 * se alguém incluir um no `@cah/customization` e esquecer o desenho, o TypeScript avisa.
 */
export const HAT_MODELS: Record<Exclude<HatId, 'none'>, PartsModelSpec> = {
  ...CLASSIC_HATS,
  ...COSTUME_HATS,
  ...SILLY_HATS,
};

/** Altura do topo do chapéu acima do centro da cabeça (sem chapéu, o topo da cabeça). */
export function hatTop(hat: HatId, headRadius: number): number {
  return hat === 'none' ? headRadius : (HAT_MODELS[hat].top ?? headRadius);
}
