import type { CSSProperties } from 'react';
import type { CardId, WhiteCard } from '@cah/engine';
import { fanAngles } from '@/shared/match';
import styles from './FanHand.module.css';

interface FanHandProps {
  cards: readonly WhiteCard[];
  /** Cartas escolhidas, na ordem de leitura. */
  selected: readonly CardId[];
  /** Sem `onToggle`, a mão fica só para leitura (não é a sua vez). */
  onToggle?: (cardId: CardId) => void;
  /** Mão abaixada: só uma faixa das cartas aparece. */
  isLowered: boolean;
  onToggleLowered: () => void;
  /** Avisa qual carta está com o mouse ou o foco em cima (`null` = nenhuma). */
  onHover?: (index: number | null) => void;
}

/** Variável CSS com o giro da carta no leque (valor dinâmico, por isso fica no `style`). */
type FanCardStyle = CSSProperties & { '--fan-angle': string };

/**
 * Mão em leque do modo 3D: as cartas ficam abertas em arco, meio escondidas na borda da tela.
 * Passando o mouse (ou o foco do teclado), a carta sobe, endireita e mostra o texto inteiro.
 * O jogador pode abaixar a mão até sobrar só uma faixa, para ver melhor a mesa.
 */
export function FanHand({
  cards,
  selected,
  onToggle,
  isLowered,
  onToggleLowered,
  onHover,
}: FanHandProps) {
  const canPick = onToggle !== undefined;
  const angles = fanAngles(cards.length);

  return (
    <section
      className={isLowered ? `${styles.hand} ${styles.lowered}` : styles.hand}
      aria-label="Sua mão"
    >
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={!isLowered}
        onClick={onToggleLowered}
      >
        {isLowered ? 'Levantar cartas ▴' : 'Abaixar cartas ▾'} <kbd className={styles.key}>C</kbd>
      </button>
      <ul className={styles.fan}>
        {cards.map((card, index) => {
          const order = selected.indexOf(card.id);
          const isSelected = order >= 0;
          const style: FanCardStyle = { '--fan-angle': `${angles[index] ?? 0}deg` };
          return (
            <li key={card.id} className={styles.slot} style={style}>
              <button
                type="button"
                className={isSelected ? styles.selected : styles.card}
                aria-disabled={!canPick}
                aria-pressed={canPick ? isSelected : undefined}
                onClick={() => onToggle?.(card.id)}
                onMouseEnter={() => onHover?.(index)}
                onMouseLeave={() => onHover?.(null)}
                onFocus={() => onHover?.(index)}
                onBlur={() => onHover?.(null)}
              >
                {isSelected && (
                  <span className={styles.order} aria-label={`escolha ${order + 1}`}>
                    {order + 1}
                  </span>
                )}
                {card.text}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
