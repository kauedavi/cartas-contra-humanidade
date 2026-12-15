import type { ReactNode } from 'react';
import { timeLimitFromValue, timeLimitLabel, timeLimitToValue } from './settingsOptions';
import styles from './SettingsPanel.module.css';

/**
 * Controles usados nos painéis de regras dos dois jogos (mesmo visual e comportamento).
 * Ficam dentro do `<fieldset>` do painel, que desliga tudo para quem não é o anfitrião.
 */

/** Rótulo em cima de um controle. */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className={styles.field}>
      <span>{label}</span>
      {children}
    </label>
  );
}

interface TimeLimitSelectProps {
  /** Tempos oferecidos, em segundos (`null` = sem limite). */
  options: readonly (number | null)[];
  value: number | null;
  onChange: (limitSec: number | null) => void;
}

/** Seletor de tempo-limite. */
export function TimeLimitSelect({ options, value, onChange }: TimeLimitSelectProps) {
  return (
    <select
      className={styles.select}
      value={timeLimitToValue(value)}
      onChange={(event) => onChange(timeLimitFromValue(event.target.value))}
    >
      {options.map((limit) => (
        <option key={timeLimitToValue(limit)} value={timeLimitToValue(limit)}>
          {timeLimitLabel(limit)}
        </option>
      ))}
    </select>
  );
}

interface RuleToggleProps {
  label: string;
  /** Explicação curta embaixo do nome da regra. */
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** Caixa de marcar de uma regra da casa, com o nome e a explicação. */
export function RuleToggle({ label, hint, checked, onChange }: RuleToggleProps) {
  return (
    <label className={styles.toggle}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>
        <strong>{label}</strong>
        <small className={styles.hint}>{hint}</small>
      </span>
    </label>
  );
}
