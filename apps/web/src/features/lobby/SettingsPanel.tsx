import { CZAR_ROTATIONS, RULE_STYLES, type GameSettings } from '@cah/engine';
import { CZAR_ROTATION_TEXT, RULE_STYLE_TEXT } from '@/shared/text/messages';
import { HandSwapSetting } from './HandSwapSetting';
import { LobbyPanel } from './LobbyPanel';
import { Field, RuleToggle, TimeLimitSelect } from './SettingsFields';
import { POINTS_OPTIONS, TIME_LIMIT_OPTIONS } from './settingsOptions';
import styles from './SettingsPanel.module.css';

interface SettingsPanelProps {
  settings: GameSettings;
  /** Só o anfitrião recebe `onChange`; os demais veem as regras sem poder mudar. */
  onChange?: (settings: GameSettings) => void;
}

/** Regras da partida, escolhidas pelo anfitrião no lobby (RF-04). Os pacotes ficam no painel do jogo. */
export function SettingsPanel({ settings, onChange }: SettingsPanelProps) {
  const update = (changes: Partial<GameSettings>) => onChange?.({ ...settings, ...changes });
  const hasCzar = settings.ruleStyle === 'standard';

  return (
    <LobbyPanel title="Regras da partida">
      <fieldset className={styles.fields} disabled={!onChange}>
        {!onChange && <p className={styles.hint}>Só o anfitrião pode mudar as regras.</p>}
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
            options={TIME_LIMIT_OPTIONS}
            value={settings.playTimeLimitSec}
            onChange={(playTimeLimitSec) => update({ playTimeLimitSec })}
          />
        </Field>

        <Field label={hasCzar ? 'Tempo para o Czar decidir' : 'Tempo para votar'}>
          <TimeLimitSelect
            options={TIME_LIMIT_OPTIONS}
            value={settings.judgeTimeLimitSec}
            onChange={(judgeTimeLimitSec) => update({ judgeTimeLimitSec })}
          />
        </Field>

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

        <RuleToggle
          label="Reiniciar o Universo"
          hint="Fora da sua jogada, gaste 1 ponto para trocar quantas cartas quiser."
          checked={settings.houseRules.rebootTheUniverse}
          onChange={(rebootTheUniverse) =>
            update({ houseRules: { ...settings.houseRules, rebootTheUniverse } })
          }
        />

        <HandSwapSetting
          rule={settings.houseRules.handSwap}
          onChange={(handSwap) => update({ houseRules: { ...settings.houseRules, handSwap } })}
        />
      </fieldset>
    </LobbyPanel>
  );
}
