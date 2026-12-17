import { useMemo } from 'react';
import type { UnoPacks } from '@cah/engine-uno';
import { sunCardImageUrl } from '@/scene/lite';
import { cardHint, cardLabel } from '@/shared/text/sunCards';
import { sunFaces } from '../cardCatalog';
import styles from './SunCardGrid.module.css';

interface SunCardGridProps {
  /** Pacotes ligados na sala: as cartas deles também aparecem. */
  packs: UnoPacks;
  /** Dá para dar cartas agora (durante uma mão)? */
  isEnabled: boolean;
  onGrant: (cardId: string, label: string) => void;
}

/**
 * Todas as faces do SUN (cor por cor, os coringas e as cartas dos pacotes ligados). Clicar dá
 * uma cópia livre daquela carta: se todas estiverem em mãos ou no topo, o anfitrião recusa e o
 * painel explica.
 */
export function SunCardGrid({ packs, isEnabled, onGrant }: SunCardGridProps) {
  const faces = useMemo(() => sunFaces(packs), [packs]);
  return (
    <ul className={styles.grid}>
      {faces.map((card) => {
        const label = cardLabel(card);
        const hint = cardHint(card);
        return (
          <li key={card.id}>
            <button
              type="button"
              className={styles.card}
              disabled={!isEnabled}
              aria-label={`Dar ${label}`}
              title={hint ? `${label}: ${hint}` : label}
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
