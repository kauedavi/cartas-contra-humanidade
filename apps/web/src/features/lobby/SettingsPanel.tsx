import type { ReactNode } from 'react';
import { CZAR_ROTATIONS, RULE_STYLES, type GameSettings } from '@cah/engine';
import { CZAR_ROTATION_TEXT, RULE_STYLE_TEXT } from '@/shared/text/messages';
import { DeckPicker } from './DeckPicker';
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
  const hasCzar = settings.ruleStyle === 'standard';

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

        <Field label={hasCzar ? 'Tempo para o Czar decidir' : 'Tempo para votar'}>
          <TimeLimitSelect
            value={settings.judgeTimeLimitSec}
            onChange={(judgeTimeLimitSec) => update({ judgeTimeLimitSec })}
          />
        </Field>

        <Field label="Estilo de regras">
          <select
            className={styles.select}
            value={settings.ruleStyle}
            onChange={(event) => {
              const ruleStyle = RULE_STYLES.find((style) => style === event.target.value);
              if (ruleStyle) update({ ruleStyle });
            }}
          >
            {RULE_STYLES.map((style) => (
              <option key={style} value={style}>
                {RULE_STYLE_TEXT[style].label}
              </option>
            ))}
          </select>
        </Field>
        <p className={styles.hint}>{RULE_STYLE_TEXT[settings.ruleStyle].hint}</p>

        {hasCzar && (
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
        )}

        <h3 className={styles.subtitle}>Regras extras</h3>
        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={settings.houseRules.rebootTheUniverse}
            onChange={(event) =>
              update({ houseRules: { rebootTheUniverse: event.target.checked } })
            }
          />
          <span>
            <strong>Reiniciar o Universo</strong>
            <small className={styles.hint}>
              Fora da sua jogada, gaste 1 ponto para trocar quantas cartas quiser.
            </small>
          </span>
        </label>

        <DeckPicker
          excludedDeckIds={settings.excludedDeckIds}
          onChange={onChange && ((excludedDeckIds) => update({ excludedDeckIds }))}
        />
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
