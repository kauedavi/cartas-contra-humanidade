import { HAND_SWAP_MAX_CARDS } from '@cah/engine';
import { Button } from '@/shared/ui';
import { handSwapLabel } from '../matchView';
import type { HandSwapControl } from '../useHandSwap';
import styles from './HandSwapControls.module.css';

/** Botão e confirmação do "Trocar cartas", logo acima da mão. */
export function HandSwapControls({ swap }: { swap: HandSwapControl }) {
  const { status } = swap;
  if (!status) return null;

  if (!swap.isActive) {
    return (
      <div className={styles.bar}>
        <Button
          variant="secondary"
          disabled={!status.canSwap}
          onClick={swap.start}
          title={`Troque até ${HAND_SWAP_MAX_CARDS} cartas da mão por outras, de graça`}
        >
          🔄 {handSwapLabel(status)}
        </Button>
      </div>
    );
  }

  const count = swap.selected.length;
  return (
    <div className={styles.bar}>
      <p className={styles.text} role="status">
        Marque até {HAND_SWAP_MAX_CARDS} cartas para trocar
      </p>
      <Button disabled={count === 0} onClick={swap.confirm}>
        {count === 0 ? 'Nenhuma marcada' : `Trocar ${count} ${count === 1 ? 'carta' : 'cartas'}`}
      </Button>
      <Button variant="secondary" onClick={swap.cancel}>
        Cancelar
      </Button>
    </div>
  );
}
