import type { ReactNode } from 'react';
import styles from './ColorField.module.css';

interface ColorFieldProps {
  legend: string;
  value: string;
  palette: readonly string[];
  onChange: (color: string) => void;
  /** Botões extras ao lado da paleta (ex.: "Igual ao corpo"). */
  children?: ReactNode;
}

/** Escolha de cor: paleta pronta + seletor livre (RP-01). */
export function ColorField({ legend, value, palette, onChange, children }: ColorFieldProps) {
  return (
    <fieldset className={styles.field}>
      <legend className={styles.legend}>{legend}</legend>
      <div className={styles.swatches}>
        {palette.map((color) => (
          <button
            key={color}
            type="button"
            className={styles.swatch}
            // A cor da amostra é dinâmica (vem da paleta), por isso o estilo inline.
            style={{ background: color }}
            aria-label={`Cor ${color}`}
            aria-pressed={value.toLowerCase() === color.toLowerCase()}
            onClick={() => onChange(color)}
          />
        ))}
        <label className={styles.custom}>
          <span>Outra:</span>
          <input type="color" value={value} onChange={(event) => onChange(event.target.value)} />
        </label>
        {children}
      </div>
    </fieldset>
  );
}
