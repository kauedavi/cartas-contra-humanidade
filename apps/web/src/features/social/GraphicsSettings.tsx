import { useId } from 'react';
import {
  GRAPHICS_QUALITIES,
  GRAPHICS_QUALITY_TEXT,
  setGraphicsQuality,
  useGraphicsQuality,
} from '@/shared/graphics';
import styles from './GraphicsSettings.module.css';

/** Qualidade gráfica da mesa 3D (RV-06): baixa, média ou alta. Fica salva no navegador. */
export function GraphicsSettings() {
  const quality = useGraphicsQuality();
  const name = useId();
  return (
    <fieldset className={styles.panel}>
      <legend className={styles.legend}>Qualidade gráfica</legend>
      {GRAPHICS_QUALITIES.map((option) => (
        <label key={option} className={styles.choice}>
          <input
            type="radio"
            name={name}
            value={option}
            checked={quality === option}
            onChange={() => setGraphicsQuality(option)}
          />
          <span>
            <strong>{GRAPHICS_QUALITY_TEXT[option].label}</strong>
            <small className={styles.hint}>{GRAPHICS_QUALITY_TEXT[option].hint}</small>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
