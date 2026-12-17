import { NO_PACKS, unoDeckSize, type UnoPacks } from '@cah/engine-uno';
import { UNO_PACK_TEXT, unoPackOptions } from './unoPackOptions';
import styles from './SunPackPicker.module.css';

interface SunPackPickerProps {
  packs: UnoPacks;
  /** Ausente para quem não é o anfitrião: a lista só mostra a escolha dele. */
  onChange?: (packs: UnoPacks) => void;
}

/**
 * "Pacotes de cartas" do SUN (seção 2.7): cartas especiais que o anfitrião soma ao baralho base.
 * Todos desligados por padrão; com os três, o baralho vai de 110 para 194 cartas.
 */
export function SunPackPicker({ packs, onChange }: SunPackPickerProps) {
  const options = unoPackOptions(packs);
  return (
    <div className={styles.picker}>
      <h3 className={styles.title}>Pacotes de cartas</h3>
      <ul className={styles.list}>
        {options.map((option) => {
          const text = UNO_PACK_TEXT[option.id];
          return (
            <li key={option.id}>
              <label className={`${styles.option} ${styles[option.id]}`} title={option.cardNames}>
                <input
                  type="checkbox"
                  checked={option.isIncluded}
                  disabled={!onChange}
                  onChange={(event) => onChange?.({ ...packs, [option.id]: event.target.checked })}
                />
                <span className={styles.icon} aria-hidden="true">
                  {text.icon}
                </span>
                <span className={styles.body}>
                  <span className={styles.name}>
                    {text.name}
                    <span className={styles.count}>+{option.cardCount} cartas</span>
                  </span>
                  <span className={styles.identity}>{text.identity}</span>
                  <em className={styles.tagline}>“{text.tagline}”</em>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <div className={styles.footer}>
        <p className={styles.total}>
          Baralho da partida: <strong>{unoDeckSize(packs)}</strong> cartas
        </p>
        {onChange && (
          <button type="button" className={styles.shortcut} onClick={() => onChange(NO_PACKS)}>
            Só o baralho base
          </button>
        )}
      </div>
    </div>
  );
}
