import type { ReactNode } from 'react';
import { CZAR_ROTATIONS, type GameSettings } from '@cah/engine';
import { CZAR_ROTATION_TEXT } from '@/shared/text/messages';
import {
  POINTS_OPTIONS,
  TIME_LIMIT_OPTIONS,
  timeLimitFromValue,
  timeLimitLabel,
  timeLimitToValue,
} from './settingsOptions';
import styles from './SettingsPanel.module.css';

interface SettingsPanelProps {
  settings: GameSettings;
  /** Só o anfitrião recebe `onChange`; os demais veem as regras sem poder mudar. */
  onChange?: (settings: GameSettings) => void;
}

/** Regras da partida, escolhidas pelo anfitrião no lobby (RF-04). */
export function SettingsPanel({ settings, onChange }: SettingsPanelProps) {
  const update = (changes: Partial<GameSettings>) => onChange?.({ ...settings, ...changes });

  return (
    <section className={styles.panel} aria-labelledby="settings-title">
      <h2 id="settings-title">Regras da partida</h2>
      {!onChange && <p className={styles.hint}>Só o anfitrião pode mudar as regras.</p>}

      <fieldset className={styles.fields} disabled={!onChange}>
        <Field label="Meta de pontos">
          <select
            className={styles.select}
            value={settings.pointsToWin}
            onChange={(event) => update({ pointsToWin: Number(event.target.value) })}
          >
            {POINTS_OPTIONS.map((points) => (
              <option key={points} value={points}>
                {points} pontos
              </option>
            ))}
          </select>
        </Field>

        <Field label="Tempo para jogar cartas">
          <TimeLimitSelect
            value={settings.playTimeLimitSec}
            onChange={(playTimeLimitSec) => update({ playTimeLimitSec })}
          />
        </Field>

        <Field label="Tempo para o Czar decidir">
          <TimeLimitSelect
            value={settings.judgeTimeLimitSec}
            onChange={(judgeTimeLimitSec) => update({ judgeTimeLimitSec })}
          />
        </Field>

        <Field label="Ordem do Czar">
          <select
            className={styles.select}
            value={settings.czarRotation}
            onChange={(event) => {
              const czarRotation = CZAR_ROTATIONS.find((r) => r === event.target.value);
              if (czarRotation) update({ czarRotation });
            }}
          >
            {CZAR_ROTATIONS.map((rotation) => (
              <option key={rotation} value={rotation}>
                {CZAR_ROTATION_TEXT[rotation]}
              </option>
            ))}
          </select>
        </Field>
      </fieldset>
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className={styles.field}>
      <span>{label}</span>
      {children}
    </label>
  );
}

interface TimeLimitSelectProps {
  value: number | null;
  onChange: (limitSec: number | null) => void;
}

function TimeLimitSelect({ value, onChange }: TimeLimitSelectProps) {
  return (
    <select
      className={styles.select}
      value={timeLimitToValue(value)}
      onChange={(event) => onChange(timeLimitFromValue(event.target.value))}
    >
      {TIME_LIMIT_OPTIONS.map((limit) => (
        <option key={timeLimitToValue(limit)} value={timeLimitToValue(limit)}>
          {timeLimitLabel(limit)}
        </option>
      ))}
    </select>
  );
}
