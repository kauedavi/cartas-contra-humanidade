import type { UnoCard, UnoCardKind, UnoPublicPlayer } from '@cah/engine-uno';
import { Button, useModalDialog } from '@/shared/ui';
import { cardLabel } from '../unoMatchView';
import { SunCard } from './SunCard';
import styles from './TargetPicker.module.css';

/** A pergunta de cada efeito com alvo (`swap` = troca de mão do 7 e da Troca de Deck). */
const TARGET_QUESTION: Partial<Readonly<Record<UnoCardKind | 'swap', string>>> = {
  swap: 'com quem você troca de mão?',
  heist: 'de quem você rouba 2 cartas?',
  gift: 'para quem vai o presente?',
  telescope: 'de quem você espia a mão?',
  crosshair: 'quem perde a próxima vez?',
  freeze: 'quem você congela?',
  duel: 'com quem você duela?',
  openHand: 'de quem a mão fica aberta?',
  satellite: 'quem recebe o Satélite?',
  comet: 'quem fica com o Cometa?',
};

interface TargetPickerProps {
  /** A carta que pede o alvo. */
  card: UnoCard;
  /** O efeito com alvo (o do Eco é o da carta que ele copia). */
  kind: UnoCardKind | 'swap';
  /** Quem pode ser o alvo. */
  targets: readonly UnoPublicPlayer[];
  onChoose: (playerId: string) => void;
  onCancel: () => void;
}

/**
 * Escolha do alvo antes de enviar a jogada: com quem trocar de mão (7 com a regra 7 e 0, Troca
 * de Deck) ou o alvo de uma carta de pacote (Assalto, Congelar, Cometa...). Mostra quantas
 * cartas cada um tem. Esc cancela.
 */
export function TargetPicker({ card, kind, targets, onChoose, onCancel }: TargetPickerProps) {
  const dialog = useModalDialog();
  const question = TARGET_QUESTION[kind] ?? 'quem é o alvo?';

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
        {cardLabel(card)}: {question}
      </h2>
      {targets.length === 0 ? (
        <p role="status">Ninguém pode ser o alvo agora (só vale quem está conectado).</p>
      ) : (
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
      )}
      <Button variant="secondary" onClick={onCancel}>
        Cancelar <kbd>Esc</kbd>
      </Button>
    </dialog>
  );
}
