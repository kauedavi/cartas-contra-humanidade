import type { GameView } from '@cah/protocol';
import { sunCardImageUrl } from '@/scene/lite';
import { cardLabel } from '@/shared/text/sunCards';
import styles from './BotHand.module.css';

/** A mão de um bot, como ele a vê (só na sala de admin dá para espiar). */
export function BotHand({ view }: { view: GameView | null }) {
  if (!view || view.hand.length === 0) return <p className={styles.empty}>Sem cartas na mão.</p>;

  if (view.game === 'cah') {
    return (
      <ul className={styles.cah}>
        {view.hand.map((card) => (
          <li key={card.id} className={styles.white}>
            {card.text}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul className={styles.sun}>
      {view.hand.map((card) => (
        <li key={card.id}>
          <img
            src={sunCardImageUrl(card)}
            alt={cardLabel(card)}
            title={cardLabel(card)}
            className={styles.sunCard}
          />
        </li>
      ))}
    </ul>
  );
}
