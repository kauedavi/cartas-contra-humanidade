import type { CatalogItem } from '@cah/customization';
import styles from './ChoiceGrid.module.css';

interface ChoiceGridProps<Id extends string> {
  legend: string;
  items: readonly CatalogItem<Id>[];
  value: Id;
  onChange: (id: Id) => void;
}

/** Grade de opções do catálogo (chapéus, acessórios, expressões); a escolhida fica marcada. */
export function ChoiceGrid<Id extends string>({
  legend,
  items,
  value,
  onChange,
}: ChoiceGridProps<Id>) {
  return (
    <fieldset className={styles.field}>
      <legend className={styles.legend}>{legend}</legend>
      <div className={styles.grid}>
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={styles.choice}
            aria-pressed={item.id === value}
            onClick={() => onChange(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
