import { Button } from '@/shared/ui';
import { GraphicsSettings } from './GraphicsSettings';
import { SoundSettings } from './SoundSettings';
import styles from './SettingsPanel.module.css';

interface SettingsPanelProps {
  /** Abre os créditos (cartas, licença e bibliotecas). */
  onShowCredits: () => void;
}

/** Painel de ajustes do dock: volumes (RA-02), qualidade gráfica (RV-06) e créditos (RD-04). */
export function SettingsPanel({ onShowCredits }: SettingsPanelProps) {
  return (
    <div className={styles.panel}>
      <SoundSettings />
      <hr className={styles.divider} />
      <GraphicsSettings />
      <hr className={styles.divider} />
      <Button variant="secondary" onClick={onShowCredits}>
        Créditos e licença
      </Button>
    </div>
  );
}
