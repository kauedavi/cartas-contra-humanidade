import { parseGraphicsQuality, suggestedQuality, type GraphicsQuality } from './graphicsQuality';

/**
 * A qualidade escolhida, guardada no navegador. Sem escolha salva, usa a sugestão
 * calculada a partir do PC (e não salva nada até o jogador mexer).
 */

const STORAGE_KEY = 'cah:graphics';

let quality = loadQuality();
const listeners = new Set<() => void>();

function loadQuality(): GraphicsQuality {
  try {
    const saved = parseGraphicsQuality(localStorage.getItem(STORAGE_KEY));
    if (saved) return saved;
  } catch {
    // localStorage bloqueado (modo privado restrito): segue com a sugestão.
  }
  return suggestedQuality(deviceHints());
}

function deviceHints() {
  // `deviceMemory` só existe no Chrome/Edge e não está nos tipos do TypeScript.
  const memory: unknown = Reflect.get(navigator, 'deviceMemory');
  return {
    cores: navigator.hardwareConcurrency || undefined,
    memoryGb: typeof memory === 'number' ? memory : undefined,
  };
}

/** Qualidade atual. */
export function getGraphicsQuality(): GraphicsQuality {
  return quality;
}

/** Troca a qualidade, salva no navegador e avisa quem está ouvindo. */
export function setGraphicsQuality(next: GraphicsQuality): void {
  if (next === quality) return;
  quality = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Sem localStorage a escolha vale só até fechar a aba.
  }
  for (const listener of listeners) listener();
}

/** Ouve as mudanças (formato do `useSyncExternalStore`). */
export function subscribeGraphicsQuality(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
