import { Button } from '@/shared/ui';
import styles from './StatusScreen.module.css';

interface StatusScreenProps {
  message: string;
  /** Explicação menor, abaixo da mensagem. */
  hint?: string;
  onBack: () => void;
  backLabel?: string;
  loading?: boolean;
}

/** Tela de aviso: conectando, sala não encontrada, recusado... */
export function StatusScreen({
  message,
  hint,
  onBack,
  backLabel = 'Voltar',
  loading,
}: StatusScreenProps) {
  return (
    <main className={styles.screen}>
      {loading && <div className={styles.spinner} aria-hidden />}
      <p className={styles.message} role="status">
        {message}
      </p>
      {hint && <p className={styles.hint}>{hint}</p>}
      <Button variant="secondary" onClick={onBack}>
        {backLabel}
      </Button>
    </main>
  );
}
