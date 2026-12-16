import type { CSSProperties } from 'react';
import type { UnoCard } from '@cah/engine-uno';
import { fanAngles } from '@/shared/match';
import { isDeckSwap } from '../deckSwapLuck';
import { handCardLabel } from '../unoMatchView';
import { SunCard } from './SunCard';
import styles from './SunFanHand.module.css';

interface SunFanHandProps {
  cards: readonly UnoCard[];
  /** Cartas que dá para jogar agora (as outras ficam apagadas e não são enviadas). */
  playableIds: ReadonlySet<string>;
  /** Cartas escolhidas para uma jogada de várias cartas (Espelho/Sequência), na ordem. */
  selectedIds?: readonly string[];
  onPlay: (card: UnoCard) => void;
  /** Cartas largadas na mesa: só uma faixa delas aparece e o boneco não segura o leque. */
  isLowered: boolean;
  onToggleLowered: () => void;
  /** Tecla que larga ou pega as cartas (mostrada no botão). */
  toggleKey: string;
  /** Avisa qual carta está com o mouse ou o foco em cima (`null` = nenhuma). */
  onHover?: (index: number | null) => void;
}

/** Variável CSS com o giro da carta no leque (valor dinâmico, por isso fica no `style`). */
type FanCardStyle = CSSProperties & { '--fan-angle': string };

/**
 * Mão em leque do SUN no modo 3D (RUV-1, RUV-2): as cartas ficam em arco na borda de baixo,
 * quase inteiras à vista; as que servem ficam um pouco mais altas, as outras ficam apagadas.
 * Com o mouse (ou o foco) em cima, a carta sobe e endireita. Mãos grandes apertam o leque.
 * As escolhidas para uma jogada de várias cartas ficam erguidas e mostram a ordem.
 * O jogador pode largar as cartas na mesa (RE-07): sobra só uma faixa, para ver melhor a mesa.
 */
export function SunFanHand({
  cards,
  playableIds,
  selectedIds = [],
  onPlay,
  isLowered,
  onToggleLowered,
  toggleKey,
  onHover,
}: SunFanHandProps) {
  const angles = fanAngles(cards.length);
  const isChaining = selectedIds.length > 0;
  return (
    <section
      className={isLowered ? `${styles.hand} ${styles.lowered}` : styles.hand}
      aria-label={`Sua mão: ${cards.length} cartas`}
    >
      {cards.length > 0 && (
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={!isLowered}
          onClick={onToggleLowered}
        >
          {isLowered ? 'Pegar as cartas ▴' : 'Cartas na mesa ▾'}{' '}
          <kbd className={styles.key}>{toggleKey.toUpperCase()}</kbd>
        </button>
      )}
      <ul className={styles.fan}>
        {cards.map((card, index) => {
          const isPlayable = playableIds.has(card.id);
          const position = selectedIds.indexOf(card.id);
          const order = position === -1 ? null : position + 1;
          const className =
            order !== null ? styles.selected : isPlayable ? styles.playable : styles.card;
          const style: FanCardStyle = { '--fan-angle': `${angles[index] ?? 0}deg` };
          return (
            <li key={card.id} className={styles.slot} style={style}>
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
