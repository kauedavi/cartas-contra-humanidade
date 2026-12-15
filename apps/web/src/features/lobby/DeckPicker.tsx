import { DECKS, RECOMMENDED_DECK_ID } from '@cah/cards';
import { deckOptions, onlyDeck, selectionTotals, toggleDeck } from './deckSelection';
import styles from './DeckPicker.module.css';

interface DeckPickerProps {
  excludedDeckIds: readonly string[];
  /** Ausente para quem não é o anfitrião: a lista só mostra a escolha dele. */
  onChange?: (excludedDeckIds: readonly string[]) => void;
}

/**
 * "Pacotes de cartas": quais pacotes entram na partida (todos, por padrão).
 * A lista rola dentro do painel (roda do mouse), para não empurrar o resto da tela.
 */
export function DeckPicker({ excludedDeckIds, onChange }: DeckPickerProps) {
  const options = deckOptions(DECKS, excludedDeckIds, RECOMMENDED_DECK_ID);
  const totals = selectionTotals(DECKS, excludedDeckIds);

  return (
    <div className={styles.picker}>
      <h3 className={styles.title}>Pacotes de cartas</h3>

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
                disabled={option.isLocked || !onChange}
                onChange={(event) =>
                  onChange?.(toggleDeck(excludedDeckIds, option.id, event.target.checked))
                }
              />
              <span className={styles.name}>
                {option.name}
                {option.isRecommended && <span className={styles.badge}>(Recomendado)</span>}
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

      <div className={styles.footer}>
        <p className={styles.total}>
          Na partida: <strong>{totals.blackCount}</strong> pretas ·{' '}
          <strong>{totals.whiteCount}</strong> brancas
        </p>
        {onChange && (
          <div className={styles.shortcuts}>
            <button type="button" className={styles.shortcut} onClick={() => onChange([])}>
              Todos
            </button>
            <button
              type="button"
              className={styles.shortcut}
              onClick={() => onChange(onlyDeck(DECKS, RECOMMENDED_DECK_ID))}
            >
              Só o recomendado
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
