import { useState } from 'react';
import { randomizeSkin, type Skin } from '@cah/customization';

/** Rascunho da skin enquanto o editor está aberto: só vale depois de "Salvar". */
export function useSkinDraft(initial: Skin) {
  const [draft, setDraft] = useState(initial);
  return {
    draft,
    update: (change: (skin: Skin) => Skin) => setDraft(change),
    randomize: () => setDraft((skin) => randomizeSkin(skin, Math.random)),
  };
}
