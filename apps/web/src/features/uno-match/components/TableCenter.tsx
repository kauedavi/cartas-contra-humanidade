import type { UnoView } from '@cah/protocol';
import { stackHeatOf } from '../stackHeat';
import type { TurnPhase } from '../unoMatchView';
import { LastPlay } from './LastPlay';
import { StackCounter } from './StackCounter';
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
 * Centro da mesa no 2D (RUV-4 a RUV-6): monte de compra, a última jogada (com quem jogou),
 * cor atual (com ícone e nome), sentido da vez e o acúmulo de +2/+4, se houver. No acúmulo,
 * o total aparece em cima das cartas, com glitch e uma chama na cor do nível.
 */
export function TableCenter({ view, turn, onDraw }: TableCenterProps) {
  const heat = stackHeatOf(view);
  return (
    <div className={styles.table}>
      <button
        type="button"
        className={styles.pile}
        disabled={!onDraw}
        onClick={onDraw}
        aria-label={`Comprar do monte (${view.drawPileSize} cartas)`}
      >
        <SunCardBack size="fill" />
        <span className={styles.count}>{view.drawPileSize}</span>
      </button>

      <div className={styles.discard}>
        <LastPlay turn={turn} players={view.players} size="large" />
        {heat && (
          <div className={styles.stack}>
            <StackCounter heat={heat} />
          </div>
        )}
      </div>

      <TurnStatus turn={turn} />
    </div>
  );
}
