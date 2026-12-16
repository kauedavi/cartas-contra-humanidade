import type { UnoCard, UnoPublicPlayer } from '@cah/engine-uno';
import { Button, useModalDialog } from '@/shared/ui';
import { cardLabel } from '../unoMatchView';
import { SunCard } from './SunCard';
import styles from './TargetPicker.module.css';

interface TargetPickerProps {
  /** A carta que troca de mão (7 ou Troca de Deck). */
  card: UnoCard;
  /** Com quem dá para trocar de mão. */
  targets: readonly UnoPublicPlayer[];
  onChoose: (playerId: string) => void;
  onCancel: () => void;
}

/**
 * Escolha de com quem trocar de mão ao jogar um 7 (regra 7 e 0) ou a Troca de Deck, antes de
 * enviar a jogada.
 * Mostra quantas cartas cada um tem. Esc cancela.
 */
export function TargetPicker({ card, targets, onChoose, onCancel }: TargetPickerProps) {
  const dialog = useModalDialog();

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="target-picker-title"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <SunCard card={card} size="small" />
      <h2 id="target-picker-title" className={styles.title}>
        {cardLabel(card)}: com quem você troca de mão?
      </h2>
      <ul className={styles.targets}>
        {targets.map((player, index) => (
          <li key={player.id}>
            <button
              type="button"
              className={styles.target}
              autoFocus={index === 0}
              onClick={() => onChoose(player.id)}
            >
              <strong>{player.name}</strong>
              <span>
                {player.handSize} {player.handSize === 1 ? 'carta' : 'cartas'}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <Button variant="secondary" onClick={onCancel}>
        Cancelar <kbd>Esc</kbd>
      </Button>
    </dialog>
  );
}
