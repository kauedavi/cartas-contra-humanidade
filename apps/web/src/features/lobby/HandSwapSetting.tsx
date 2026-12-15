import { HAND_SWAP_INTERVALS, HAND_SWAP_MAX_CARDS, type HandSwapRule } from '@cah/engine';
import { handSwapIntervalLabel } from './settingsOptions';
import styles from './SettingsPanel.module.css';

interface HandSwapSettingProps {
  rule: HandSwapRule;
  onChange: (rule: HandSwapRule) => void;
}

/**
 * Regra "Trocar cartas": a caixa de marcar liga a regra e o seletor diz de quantas em quantas
 * rodadas cada jogador pode trocar. O intervalo fica guardado mesmo com a regra desligada.
 */
export function HandSwapSetting({ rule, onChange }: HandSwapSettingProps) {
  return (
    <div className={styles.toggleGroup}>
      <label className={styles.toggle}>
        <input
          type="checkbox"
          checked={rule.enabled}
          onChange={(event) => onChange({ ...rule, enabled: event.target.checked })}
        />
        <span>
          <strong>Trocar cartas</strong>
          <small className={styles.hint}>
            Troque até {HAND_SWAP_MAX_CARDS} cartas da mão por outras, de graça, de tempos em
            tempos.
          </small>
        </span>
      </label>
      <label className={styles.interval}>
        <span>Intervalo:</span>
        <select
          className={styles.select}
          value={rule.everyRounds}
          disabled={!rule.enabled}
          onChange={(event) => {
            const everyRounds = HAND_SWAP_INTERVALS.find((n) => n === Number(event.target.value));
            if (everyRounds) onChange({ ...rule, everyRounds });
          }}
        >
          {HAND_SWAP_INTERVALS.map((n) => (
            <option key={n} value={n}>
              {handSwapIntervalLabel(n)}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
