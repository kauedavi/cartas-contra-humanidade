import { DECKS, RECOMMENDED_DECK_ID } from '@cah/cards';
import { Button } from '@/shared/ui';
import { deckOptions, onlyDeck, selectionTotals, toggleDeck } from './deckSelection';
import styles from './DeckPicker.module.css';

interface DeckPickerProps {
  excludedDeckIds: readonly string[];
  /** Ausente para quem não é o anfitrião: a lista só mostra a escolha dele. */
  onChange?: (excludedDeckIds: readonly string[]) => void;
}

/** Categoria "Pacotes": quais pacotes de cartas entram na partida (todos, por padrão). */
export function DeckPicker({ excludedDeckIds, onChange }: DeckPickerProps) {
  const options = deckOptions(DECKS, excludedDeckIds, RECOMMENDED_DECK_ID);
  const totals = selectionTotals(DECKS, excludedDeckIds);

  return (
    <div className={styles.picker}>
      <div className={styles.header}>
        <h3 className={styles.title}>Pacotes</h3>
        {onChange && (
          <div className={styles.shortcuts}>
            <Button variant="secondary" className={styles.shortcut} onClick={() => onChange([])}>
              Todos
            </Button>
            <Button
              variant="secondary"
              className={styles.shortcut}
              onClick={() => onChange(onlyDeck(DECKS, RECOMMENDED_DECK_ID))}
            >
              Só o recomendado
            </Button>
          </div>
        )}
      </div>

      <ul className={styles.list}>
        {options.map((option) => (
          <li key={option.id}>
            <label
              className={styles.option}
              title={
                option.isLocked ? 'Sem este pacote faltariam cartas para a partida.' : undefined
              }
            >
              <input
                type="checkbox"
                checked={option.isIncluded}
                disabled={option.isLocked}
                onChange={(event) =>
                  onChange?.(toggleDeck(excludedDeckIds, option.id, event.target.checked))
                }
              />
              <span className={styles.name}>
                {option.name}
                {option.isRecommended && <span className={styles.badge}>Recomendado</span>}
              </span>
              <span className={styles.counts}>
                <span aria-label={`${option.blackCount} cartas pretas`}>
                  ⬛ {option.blackCount}
                </span>
                <span aria-label={`${option.whiteCount} cartas brancas`}>
                  ⬜ {option.whiteCount}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>

      <p className={styles.total}>
        Na partida: <strong>{totals.blackCount}</strong> pretas e{' '}
        <strong>{totals.whiteCount}</strong> brancas
      </p>
    </div>
  );
}
