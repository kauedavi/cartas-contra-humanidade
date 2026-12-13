import { useState } from 'react';
import { inviteLink } from '@/shared/session';

/** Tempo que o botão mostra "Link copiado!". */
const COPIED_FEEDBACK_MS = 2_000;

/**
 * Copia o link de convite da sala. A área de transferência só existe em https/localhost
 * (e o navegador pode negar a permissão): aí o link aparece numa caixinha para copiar à mão.
 */
export function useInviteLink(roomCode: string) {
  const [isCopied, setCopied] = useState(false);

  async function copy() {
    const link = inviteLink(roomCode);
    if (!(await writeToClipboard(link))) {
      window.prompt('Copie o link de convite:', link);
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
  }

  return { isCopied, copy: () => void copy() };
}

async function writeToClipboard(text: string): Promise<boolean> {
  if (!window.isSecureContext || !('clipboard' in navigator)) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
