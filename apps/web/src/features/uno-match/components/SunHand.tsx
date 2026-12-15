import type { UnoCard } from '@cah/engine-uno';
import { cardLabel } from '../unoMatchView';
import { SunCard } from './SunCard';
import styles from './SunHand.module.css';

interface SunHandProps {
  cards: readonly UnoCard[];
  /** Cartas que dá para jogar agora (as outras ficam opacas e não são enviadas). */
  playableIds: ReadonlySet<string>;
  onPlay: (card: UnoCard) => void;
  /** Avisa qual carta está com o mouse ou o foco em cima (`null` = nenhuma). */
  onHover?: (index: number | null) => void;
}

/**
 * Mão do SUN no 2D (RUV-1, RUV-2): uma fileira que rola para o lado quando a mão cresce.
 * As cartas que servem sobem e brilham; as outras ficam apagadas.
 */
export function SunHand({ cards, playableIds, onPlay, onHover }: SunHandProps) {
  if (cards.length === 0) {
    return (
      <section className={styles.hand} aria-label="Sua mão">
        <p className={styles.empty}>Suas cartas chegam no começo da próxima mão.</p>
      </section>
    );
  }

  return (
    <section className={styles.hand} aria-label={`Sua mão: ${cards.length} cartas`}>
      <ul className={styles.cards}>
        {cards.map((card, index) => {
          const isPlayable = playableIds.has(card.id);
          return (
            <li key={card.id}>
              <button
                type="button"
                className={isPlayable ? styles.playable : styles.card}
                aria-disabled={!isPlayable}
                aria-label={isPlayable ? `Jogar ${cardLabel(card)}` : cardLabel(card)}
                onClick={() => isPlayable && onPlay(card)}
                onMouseEnter={() => onHover?.(index)}
                onMouseLeave={() => onHover?.(null)}
                onFocus={() => onHover?.(index)}
                onBlur={() => onHover?.(null)}
              >
                <SunCard card={card} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
