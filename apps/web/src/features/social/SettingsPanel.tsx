import { GraphicsSettings } from './GraphicsSettings';
import { SoundSettings } from './SoundSettings';
import styles from './SettingsPanel.module.css';

/** Painel de ajustes do dock: volumes (RA-02) e qualidade gráfica (RV-06). */
export function SettingsPanel() {
  return (
    <div className={styles.panel}>
      <SoundSettings />
      <hr className={styles.divider} />
      <GraphicsSettings />
    </div>
  );
}
