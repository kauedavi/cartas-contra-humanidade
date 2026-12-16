import type { UnoCard } from '@cah/engine-uno';
import { Button } from '@/shared/ui';
import { drawTotalOf } from '../playDraft';
import styles from './ChainPrompt.module.css';

interface ChainPromptProps {
  /** As cartas escolhidas, na ordem (a primeira é a que combina com o topo). */
  cards: readonly UnoCard[];
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Jogada com várias cartas (Espelho e Sequência): fica logo acima da mão enquanto o jogador
 * junta as cartas acesas. Jogar envia todas de uma vez; Esc ou Cancelar desiste.
 */
export function ChainPrompt({ cards, onConfirm, onCancel }: ChainPromptProps) {
  const count = cards.length;
  const draw = drawTotalOf(cards);
  return (
    <div className={styles.prompt}>
      <p className={styles.text} role="status">
        {count === 1
          ? 'Clique nas cartas acesas para jogar junto'
          : `Jogada com ${count} cartas${draw > 0 ? `: +${draw}` : ''}`}
      </p>
      <Button onClick={onConfirm}>{count === 1 ? 'Jogar só esta' : `Jogar ${count} cartas`}</Button>
      <Button variant="secondary" onClick={onCancel}>
        Cancelar <kbd>Esc</kbd>
      </Button>
    </div>
  );
}
