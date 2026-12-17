import { UNO_SCORING_MODES, type UnoSettings } from '@cah/engine-uno';
import { LobbyPanel } from './LobbyPanel';
import { Field, RuleToggle, TimeLimitSelect } from './SettingsFields';
import { UNO_SCORING_TEXT, UNO_TARGET_OPTIONS, UNO_TURN_OPTIONS } from './unoSettingsOptions';
import styles from './SettingsPanel.module.css';

interface UnoSettingsPanelProps {
  settings: UnoSettings;
  /** Só o anfitrião recebe `onChange`; os demais veem as regras sem poder mudar. */
  onChange?: (settings: UnoSettings) => void;
}

/** Regras do SUN, escolhidas pelo anfitrião no lobby (seção 2.3 e 2.4 do plano). */
export function UnoSettingsPanel({ settings, onChange }: UnoSettingsPanelProps) {
  const update = (changes: Partial<UnoSettings>) => onChange?.({ ...settings, ...changes });
  const { houseRules } = settings;

  return (
    <LobbyPanel title="Regras da partida">
      <fieldset className={styles.fields} disabled={!onChange}>
        {!onChange && <p className={styles.hint}>Só o anfitrião pode mudar as regras.</p>}
        <Field label="Pontuação">
          <select
            className={styles.select}
            value={settings.scoring}
            onChange={(event) => {
              const scoring = UNO_SCORING_MODES.find((mode) => mode === event.target.value);
              if (scoring) update({ scoring });
            }}
          >
            {UNO_SCORING_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {UNO_SCORING_TEXT[mode].label}
              </option>
            ))}
          </select>
        </Field>
        <p className={styles.hint}>{UNO_SCORING_TEXT[settings.scoring].hint}</p>

        {settings.scoring === 'points' && (
          <Field label="Meta de pontos">
            <select
              className={styles.select}
              value={settings.targetScore}
              onChange={(event) => update({ targetScore: Number(event.target.value) })}
            >
              {UNO_TARGET_OPTIONS.map((points) => (
                <option key={points} value={points}>
                  {points} pontos
                </option>
              ))}
            </select>
          </Field>
        )}

        <Field label="Tempo por vez">
          <TimeLimitSelect
            options={UNO_TURN_OPTIONS}
            value={settings.turnSeconds}
            onChange={(turnSeconds) => update({ turnSeconds })}
          />
        </Field>

        <RuleToggle
          label="Acumular +2 e +4"
          hint="Quem recebe +2 ou +4 pode responder com outro e passar o total adiante. Com o Supernova, a escada é +2 < +4 < +6 < +10 (teto de 40 cartas)."
          checked={houseRules.stacking}
          onChange={(stacking) => update({ houseRules: { ...houseRules, stacking } })}
        />
        <RuleToggle
          label="Comprar até poder"
          hint="Sem carta para jogar, compra até sair uma que sirva."
          checked={houseRules.drawUntilPlayable}
          onChange={(drawUntilPlayable) =>
            update({ houseRules: { ...houseRules, drawUntilPlayable } })
          }
        />
        <RuleToggle
          label="Corte"
          hint="Quem tiver uma carta idêntica à da mesa (mesma cor e número ou símbolo) joga fora da vez, e a vez segue dele."
          checked={houseRules.jumpIn}
          onChange={(jumpIn) => update({ houseRules: { ...houseRules, jumpIn } })}
        />
        <RuleToggle
          label="7 e 0"
          hint="Jogar um 7 troca sua mão com a de quem você escolher; jogar um 0 passa todas as mãos no sentido do jogo."
          checked={houseRules.sevenZero}
          onChange={(sevenZero) => update({ houseRules: { ...houseRules, sevenZero } })}
        />
        <RuleToggle
          label="Desafio do +4"
          hint="O +4 só vale sem carta da cor da mesa. Quem recebe pode desafiar: se era blefe, quem jogou compra 4; se não era, quem desafiou compra 6. Vale também para o +10 do Supernova."
          checked={houseRules.wildDrawFourChallenge}
          onChange={(wildDrawFourChallenge) =>
            update({ houseRules: { ...houseRules, wildDrawFourChallenge } })
          }
        />
        <RuleToggle
          label="Espelho"
          hint="Na sua jogada, dá para descartar junto cartas que combinam com a anterior: mesma cor, mesmo número ou mesmo símbolo (coringas não). Cada efeito conta: dois Pular pulam dois, dois +2 dão +4."
          checked={houseRules.mirror}
          onChange={(mirror) => update({ houseRules: { ...houseRules, mirror } })}
        />
        <RuleToggle
          label="Sequência"
          hint="+2 e +4 de qualquer cor se combinam: dá para jogar vários de uma vez (somando tudo) e, com Acumular, responder um +4 com +2."
          checked={houseRules.drawSequence}
          onChange={(drawSequence) => update({ houseRules: { ...houseRules, drawSequence } })}
        />
      </fieldset>
    </LobbyPanel>
  );
}
