import type { UnoView } from '@cah/protocol';
import { nameOf } from '@/shared/match';
import { turnOf } from '../unoMatchView';
import styles from './TurnInfo.module.css';

/** Informações do SUN na barra do topo: mão, de quem é a vez e a meta. */
export function TurnInfo({ view }: { view: UnoView }) {
  const turn = turnOf(view);
  const isMine = turn?.currentId === view.playerId;
  return (
    <span className={styles.info}>
      <span>Mão {view.handNumber}</span>
      {turn && (
        <span className={isMine ? styles.mine : undefined} role="status">
          {isMine ? 'Sua vez!' : `Vez de ${nameOf(view.players, turn.currentId)}`}
        </span>
      )}
      {view.settings.scoring === 'points' && (
        <span className={styles.goal}>Meta: {view.settings.targetScore} pontos</span>
      )}
    </span>
  );
}
