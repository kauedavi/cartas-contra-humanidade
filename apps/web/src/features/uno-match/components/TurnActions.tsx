import { Button } from '@/shared/ui';
import styles from './TurnActions.module.css';

interface TurnActionsProps {
  /** Cada botão só aparece quando a ação faz sentido agora. */
  onDraw?: () => void;
  /** Quantas cartas a compra vai dar com acúmulo pendente (0 = compra normal). */
  drawPenalty: number;
  onPass?: () => void;
  onCallSun?: () => void;
  /** Desafiar o +4 recebido (regra Desafio do +4): nome de quem jogou. */
  challenge?: { name: string; onChallenge: () => void };
  /** "Pegou!": nome de quem esqueceu de avisar. */
  catchTarget?: { name: string; onCatch: () => void };
}

/**
 * Botões da vez (RUV-7) com os atalhos do teclado: C compra, P passa, S grita "SUN!" e
 * D desafia o +4.
 */
export function TurnActions({
  onDraw,
  drawPenalty,
  onPass,
  onCallSun,
  challenge,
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
      {challenge && (
        <button type="button" className={styles.challenge} onClick={challenge.onChallenge}>
          Desafiar o +4 de {challenge.name} <kbd>D</kbd>
        </button>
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
