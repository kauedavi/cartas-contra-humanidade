import type { UnoView } from '@cah/protocol';
import { cardLabel, type TurnPhase } from '../unoMatchView';
import { SunCard } from './SunCard';
import { SunCardBack } from './SunCardBack';
import { TurnStatus } from './TurnStatus';
import styles from './TableCenter.module.css';

interface TableCenterProps {
  view: UnoView;
  turn: TurnPhase;
  /** Presente quando dá para comprar agora (clicar no monte compra). */
  onDraw?: () => void;
}

/**
 * Centro da mesa (RUV-4 a RUV-6): monte de compra, carta do topo, cor atual (com ícone e nome),
 * sentido da vez e o acúmulo de +2/+4, se houver.
 */
export function TableCenter({ view, turn, onDraw }: TableCenterProps) {
  return (
    <div className={styles.table}>
      <button
        type="button"
        className={styles.pile}
        disabled={!onDraw}
        onClick={onDraw}
        aria-label={`Comprar do monte (${view.drawPileSize} cartas)`}
      >
        <SunCardBack size="large" />
        <span className={styles.count}>{view.drawPileSize}</span>
      </button>

      <figure className={styles.discard}>
        <SunCard card={turn.topCard} size="large" />
        <figcaption className={styles.caption}>{cardLabel(turn.topCard)}</figcaption>
      </figure>

      <TurnStatus turn={turn} />
    </div>
  );
}
