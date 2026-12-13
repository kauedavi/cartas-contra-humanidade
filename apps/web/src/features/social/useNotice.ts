import { useEffect, useState } from 'react';

const NOTICE_MS = 2500;

/** Aviso curto que some sozinho (ex.: "Calma!" quando passa do limite de frequência). */
export function useNotice() {
  const [notice, setNotice] = useState<{ id: number; text: string } | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  return {
    notice: notice?.text ?? null,
    show: (text: string) => setNotice({ id: Date.now(), text }),
  };
}
