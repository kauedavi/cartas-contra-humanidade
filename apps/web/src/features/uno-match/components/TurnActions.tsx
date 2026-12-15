import { Button } from '@/shared/ui';
import styles from './TurnActions.module.css';

interface TurnActionsProps {
  /** Cada botão só aparece quando a ação faz sentido agora. */
  onDraw?: () => void;
  /** Quantas cartas a compra vai dar com acúmulo pendente (0 = compra normal). */
  drawPenalty: number;
  onPass?: () => void;
  onCallSun?: () => void;
  /** "Pegou!": nome de quem esqueceu de avisar. */
  catchTarget?: { name: string; onCatch: () => void };
}

/** Botões da vez (RUV-7) com os atalhos do teclado: C compra, P passa, S grita "SUN!". */
export function TurnActions({
  onDraw,
  drawPenalty,
  onPass,
  onCallSun,
  catchTarget,
}: TurnActionsProps) {
  return (
    <div className={styles.actions}>
      {onDraw && (
        <Button onClick={onDraw}>
          {drawPenalty > 0 ? `Comprar ${drawPenalty} cartas` : 'Comprar'} <kbd>C</kbd>
        </Button>
      )}
      {onPass && (
        <Button variant="secondary" onClick={onPass}>
          Passar a vez <kbd>P</kbd>
        </Button>
      )}
      {onCallSun && (
        <button type="button" className={styles.sun} onClick={onCallSun}>
          SUN! <kbd>S</kbd>
        </button>
      )}
      {catchTarget && (
        <button type="button" className={styles.catch} onClick={catchTarget.onCatch}>
          Pegou! {catchTarget.name} não avisou
        </button>
      )}
    </div>
  );
}
