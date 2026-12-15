import { useRef, type KeyboardEvent } from 'react';
import { UNO_COLORS, type UnoCard, type UnoColor } from '@cah/engine-uno';
import { Button, useModalDialog } from '@/shared/ui';
import { COLOR_INFO, cardLabel } from '../unoMatchView';
import { SunCard } from './SunCard';
import styles from './ColorPicker.module.css';

interface ColorPickerProps {
  /** O coringa que vai ser jogado. */
  card: UnoCard;
  onChoose: (color: UnoColor) => void;
  onCancel: () => void;
}

/**
 * Escolha da cor ao jogar um coringa (RUV-3), antes de enviar a jogada.
 * Teclado: setas mudam a cor em foco, Enter escolhe e Esc cancela.
 */
export function ColorPicker({ card, onChoose, onCancel }: ColorPickerProps) {
  const dialog = useModalDialog();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function moveFocus(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const current = buttons.current.findIndex((button) => button === document.activeElement);
    const next = (current + step + UNO_COLORS.length) % UNO_COLORS.length;
    buttons.current[next]?.focus();
  }

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="color-picker-title"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <SunCard card={card} size="small" />
      <h2 id="color-picker-title" className={styles.title}>
        Escolha a cor do {cardLabel(card)}
      </h2>
      <div className={styles.colors} role="group" aria-label="Cores" onKeyDown={moveFocus}>
        {UNO_COLORS.map((color, index) => (
          <button
            key={color}
            ref={(button) => {
              buttons.current[index] = button;
            }}
            type="button"
            className={`${styles.color} ${styles[color]}`}
            autoFocus={index === 0}
            onClick={() => onChoose(color)}
          >
            <span className={styles.icon} aria-hidden="true">
              {COLOR_INFO[color].icon}
            </span>
            {COLOR_INFO[color].label}
          </button>
        ))}
      </div>
      <Button variant="secondary" onClick={onCancel}>
        Cancelar <kbd>Esc</kbd>
      </Button>
    </dialog>
  );
}
