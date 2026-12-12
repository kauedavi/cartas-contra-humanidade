import { useEffect } from 'react';
import styles from './SkipCinematic.module.css';

/** Botão "Pular cena" durante um momento de cinema; a tecla Esc faz o mesmo. */
export function SkipCinematic({ onSkip }: { onSkip: () => void }) {
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onSkip();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onSkip]);

  return (
    <button type="button" className={styles.skip} onClick={onSkip}>
      Pular cena <kbd>Esc</kbd>
    </button>
  );
}
