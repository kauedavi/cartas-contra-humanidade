import type { StackHeat } from '../stackHeat';
import styles from './StackCounter.module.css';

/**
 * Total do acúmulo de +2/+4 no 2D, com efeito de glitch e uma chama atrás na cor do nível
 * (fogo, ciano, roxo, vermelho). É só enfeite (`aria-hidden`): o texto "Acumulado: +N" do
 * painel é o que os leitores de tela anunciam.
 */
export function StackCounter({ heat }: { heat: StackHeat }) {
  const text = `+${heat.amount}`;
  return (
    <div className={`${styles.counter} ${styles[heat.tier]}`} aria-hidden="true">
      <span className={styles.flame} />
      <span className={styles.number} data-text={text}>
        {text}
      </span>
    </div>
  );
}
