import type { CSSProperties } from 'react';
import type { UnoCard } from '@cah/engine-uno';
import { fanAngles } from '@/shared/match';
import { cardLabel } from '../unoMatchView';
import { SunCard } from './SunCard';
import styles from './SunFanHand.module.css';

interface SunFanHandProps {
  cards: readonly UnoCard[];
  /** Cartas que dá para jogar agora (as outras ficam apagadas e não são enviadas). */
  playableIds: ReadonlySet<string>;
  onPlay: (card: UnoCard) => void;
  /** Avisa qual carta está com o mouse ou o foco em cima (`null` = nenhuma). */
  onHover?: (index: number | null) => void;
}

/** Variável CSS com o giro da carta no leque (valor dinâmico, por isso fica no `style`). */
type FanCardStyle = CSSProperties & { '--fan-angle': string };

/**
 * Mão em leque do SUN no modo 3D (RUV-1, RUV-2): as cartas ficam em arco na borda de baixo;
 * as que servem ficam um pouco mais altas e brilham, as outras ficam apagadas. Com o mouse
 * (ou o foco) em cima, a carta sobe e endireita. Mãos grandes apertam o leque.
 */
export function SunFanHand({ cards, playableIds, onPlay, onHover }: SunFanHandProps) {
  const angles = fanAngles(cards.length);
  return (
    <section className={styles.hand} aria-label={`Sua mão: ${cards.length} cartas`}>
      <ul className={styles.fan}>
        {cards.map((card, index) => {
          const isPlayable = playableIds.has(card.id);
          const style: FanCardStyle = { '--fan-angle': `${angles[index] ?? 0}deg` };
          return (
            <li key={card.id} className={styles.slot} style={style}>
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
                <SunCard card={card} size="large" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
