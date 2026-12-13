import type { CardId, WhiteCard } from '@cah/engine';
import styles from './Hand.module.css';

interface HandProps {
  cards: readonly WhiteCard[];
  /** Cartas escolhidas, na ordem de leitura. */
  selected: readonly CardId[];
  /** Sem `onToggle`, a mão fica só para leitura (não é a sua vez). */
  onToggle?: (cardId: CardId) => void;
}

/** Mão de cartas brancas na parte de baixo da tela (RV-03). */
export function Hand({ cards, selected, onToggle }: HandProps) {
  const canPick = onToggle !== undefined;

  // Mão vazia = entrou no meio da rodada: as cartas são dadas quando a próxima começa.
  if (cards.length === 0) {
    return (
      <section className={styles.hand} aria-label="Sua mão">
        <p className={styles.empty}>Suas cartas chegam no começo da próxima rodada.</p>
      </section>
    );
  }

  return (
    <section className={styles.hand} aria-label="Sua mão">
      <ul className={styles.cards}>
        {cards.map((card) => {
          const order = selected.indexOf(card.id);
          const isSelected = order >= 0;
          return (
            <li key={card.id}>
              <button
                type="button"
                className={isSelected ? styles.selected : styles.card}
                disabled={!canPick}
                aria-pressed={canPick ? isSelected : undefined}
                onClick={() => onToggle?.(card.id)}
              >
                {isSelected && (
                  <span className={styles.order} aria-label={`escolha ${order + 1}`}>
                    {order + 1}
                  </span>
                )}
                {card.text}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
