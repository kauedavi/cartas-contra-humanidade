import { useEffect } from 'react';

/** Troca o cursor do mouse sobre a cena 3D (o canvas não tem CSS por objeto). */
export function setCursor(cursor: 'pointer' | 'auto'): void {
  document.body.style.cursor = cursor;
}

/** Garante que o cursor volte ao normal se o objeto clicável sumir com o mouse em cima. */
export function useClickableCursor(isClickable: boolean): void {
  useEffect(() => {
    if (!isClickable) return;
    return () => setCursor('auto');
  }, [isClickable]);
}
