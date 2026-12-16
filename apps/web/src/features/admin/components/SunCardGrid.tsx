import { sunCardImageUrl } from '@/scene/lite';
import { cardLabel } from '@/shared/text/sunCards';
import { sunFaces } from '../cardCatalog';
import styles from './SunCardGrid.module.css';

/** As 55 faces não mudam: calculadas uma vez só. */
const FACES = sunFaces();

interface SunCardGridProps {
  /** Dá para dar cartas agora (durante uma mão)? */
  isEnabled: boolean;
  onGrant: (cardId: string, label: string) => void;
}

/**
 * Todas as faces do SUN (cor por cor e os coringas). Clicar dá uma cópia livre daquela carta:
 * se todas estiverem em mãos ou no topo, o anfitrião recusa e o painel explica.
 */
export function SunCardGrid({ isEnabled, onGrant }: SunCardGridProps) {
  return (
    <ul className={styles.grid}>
      {FACES.map((card) => {
        const label = cardLabel(card);
        return (
          <li key={card.id}>
            <button
              type="button"
              className={styles.card}
              disabled={!isEnabled}
              aria-label={`Dar ${label}`}
              title={label}
              onClick={() => onGrant(card.id, label)}
            >
              <img src={sunCardImageUrl(card)} alt="" draggable={false} className={styles.image} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
