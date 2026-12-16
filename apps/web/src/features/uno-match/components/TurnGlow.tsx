import type { UnoColor } from '@cah/engine-uno';
import styles from './TurnGlow.module.css';

interface TurnGlowProps {
  /** Cor da mesa, se for a sua vez; `null` fora da sua vez. */
  color: UnoColor | null;
  /** Você vai receber um acúmulo no vermelho: a borda pisca em vermelho. */
  isPanicking: boolean;
}

/**
 * A sua aura: na primeira pessoa você não vê o próprio boneco, então, na sua vez, as bordas
 * da tela brilham na cor da mesa. Quando o acúmulo chega no vermelho e vai sobrar para você,
 * a borda pisca em vermelho. Só enfeite: o aviso da vez continua no placar e nos botões.
 */
export function TurnGlow({ color, isPanicking }: TurnGlowProps) {
  if (isPanicking) return <div className={`${styles.glow} ${styles.panic}`} aria-hidden="true" />;
  if (!color) return null;
  return <div className={`${styles.glow} ${styles[color]}`} aria-hidden="true" />;
}
