import { useState } from 'react';
import type { UnoCard } from '@cah/engine-uno';
import { Button, useModalDialog } from '@/shared/ui';
import { cardLabel } from '../unoMatchView';
import { SunCard } from './SunCard';
import styles from './GiftPicker.module.css';

interface GiftPickerProps {
  /** Quantas cartas o presente leva. */
  count: number;
  /** As cartas que sobram na mão (de onde saem os presentes). */
  options: readonly UnoCard[];
  onChoose: (giftIds: readonly string[]) => void;
  onCancel: () => void;
}

/**
 * Presente de Grego (seção 2.7.2): escolha as cartas que vão para o alvo. Clicar marca ou
 * desmarca; o botão de enviar só acende com a quantidade certa. Esc cancela a jogada.
 */
export function GiftPicker({ count, options, onChoose, onCancel }: GiftPickerProps) {
  const dialog = useModalDialog();
  const [chosen, setChosen] = useState<readonly string[]>([]);
  const isComplete = chosen.length === count;

  function toggle(card: UnoCard) {
    if (chosen.includes(card.id)) return setChosen(chosen.filter((id) => id !== card.id));
    if (!isComplete) setChosen([...chosen, card.id]);
  }

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="gift-picker-title"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <h2 id="gift-picker-title" className={styles.title}>
        Presente de Grego: escolha {count} {count === 1 ? 'carta' : 'cartas'} para dar
      </h2>
      <ul className={styles.cards}>
        {options.map((card, index) => {
          const isChosen = chosen.includes(card.id);
          return (
            <li key={card.id}>
              <button
                type="button"
                className={isChosen ? styles.chosen : styles.option}
                aria-pressed={isChosen}
                aria-label={cardLabel(card)}
                autoFocus={index === 0}
                onClick={() => toggle(card)}
              >
                <SunCard card={card} size="small" />
              </button>
            </li>
          );
        })}
      </ul>
      <p className={styles.count} role="status">
        {chosen.length} de {count}
      </p>
      <div className={styles.actions}>
        <Button disabled={!isComplete} onClick={() => onChoose(chosen)}>
          Dar {count === 1 ? 'a carta' : 'as cartas'}
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancelar <kbd>Esc</kbd>
        </Button>
      </div>
    </dialog>
  );
}
