import type { UnoCard } from '@cah/engine-uno';
import { isDeckSwap } from '../deckSwapLuck';
import { handCardLabel } from '../unoMatchView';
import { SunCard } from './SunCard';
import styles from './SunHand.module.css';

interface SunHandProps {
  cards: readonly UnoCard[];
  /** Cartas que dá para jogar agora (as outras ficam opacas e não são enviadas). */
  playableIds: ReadonlySet<string>;
  /** Cartas escolhidas para uma jogada de várias cartas (Espelho/Sequência), na ordem. */
  selectedIds?: readonly string[];
  onPlay: (card: UnoCard) => void;
  /** Avisa qual carta está com o mouse ou o foco em cima (`null` = nenhuma). */
  onHover?: (index: number | null) => void;
}

/**
 * Mão do SUN no 2D (RUV-1, RUV-2): uma fileira que rola para o lado quando a mão cresce.
 * As cartas que servem sobem e brilham; as outras ficam apagadas. As escolhidas para uma
 * jogada de várias cartas sobem mais e mostram a ordem.
 */
export function SunHand({ cards, playableIds, selectedIds = [], onPlay, onHover }: SunHandProps) {
  if (cards.length === 0) {
    return (
      <section className={styles.hand} aria-label="Sua mão">
        <p className={styles.empty}>Suas cartas chegam no começo da próxima mão.</p>
      </section>
    );
  }

  const isChaining = selectedIds.length > 0;
  return (
    <section className={styles.hand} aria-label={`Sua mão: ${cards.length} cartas`}>
      <ul className={styles.cards}>
        {cards.map((card, index) => {
          const isPlayable = playableIds.has(card.id);
          const position = selectedIds.indexOf(card.id);
          const order = position === -1 ? null : position + 1;
          const className =
            order !== null ? styles.selected : isPlayable ? styles.playable : styles.card;
          return (
            <li key={card.id}>
              <button
                type="button"
                className={className}
                aria-disabled={!isPlayable}
                aria-pressed={isChaining ? order !== null : undefined}
                aria-label={handCardLabel(card, { isPlayable, order, isChaining })}
                onClick={() => isPlayable && onPlay(card)}
                onMouseEnter={() => onHover?.(index)}
                onMouseLeave={() => onHover?.(null)}
                onFocus={() => onHover?.(index)}
                onBlur={() => onHover?.(null)}
              >
                <SunCard card={card} size="fill" hasAura={isDeckSwap(card)} />
                {order !== null && (
                  <span className={styles.order} aria-hidden="true">
                    {order}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
