import { useEffect, useState } from 'react';
import styles from './ErrorToast.module.css';

/** Tempo que o aviso fica na tela. */
const VISIBLE_MS = 4_000;

/**
 * Aviso rápido de jogada recusada pelo anfitrião. Some sozinho depois de alguns segundos.
 * Use `key` com o erro, para um erro diferente aparecer de novo.
 */
export function ErrorToast({ message }: { message: string }) {
  const [isVisible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, []);

  if (!isVisible) return null;
  return (
    <p className={styles.toast} role="alert">
      {message}
    </p>
  );
}
