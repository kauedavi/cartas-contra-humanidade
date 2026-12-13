import { parseSkin, salvageSkin, skinSchema, starterSkin, type Skin } from '@cah/customization';

/**
 * A skin fica salva neste navegador (RP-07), no `localStorage`: vale para todas as salas
 * e continua lá depois de fechar o jogo.
 */
const SKIN_KEY = 'cah:skin';

/** Skin salva; na primeira vez, cria uma com cor sorteada (para ninguém ficar igual). */
export function loadSavedSkin(): Skin {
  try {
    const stored = localStorage.getItem(SKIN_KEY);
    if (stored) {
      const data: unknown = JSON.parse(stored);
      const parsed = skinSchema.safeParse(data);
      if (parsed.success) return parsed.data;
      // Salva por outra versão do jogo: mantém o que ainda vale (e a foto) e completa o resto.
      const repaired = salvageSkin(data, starterSkin(Math.random));
      saveSkin(repaired);
      return repaired;
    }
  } catch {
    // Dado corrompido (JSON quebrado) ou armazenamento bloqueado: começa com uma skin nova.
  }
  const created = starterSkin(Math.random);
  saveSkin(created);
  return created;
}

/** Salva a skin. Se não couber (armazenamento cheio), salva sem a foto. */
export function saveSkin(skin: Skin): void {
  const valid = parseSkin(skin);
  try {
    localStorage.setItem(SKIN_KEY, JSON.stringify(valid));
  } catch {
    try {
      localStorage.setItem(
        SKIN_KEY,
        JSON.stringify({ ...valid, face: { ...valid.face, image: null } }),
      );
    } catch {
      // Sem armazenamento (modo privado restrito): a skin vale só nesta visita.
    }
  }
}
