import type { ReactNode } from 'react';
import styles from './Card.module.css';

export interface CardProps {
  variant: 'black' | 'white';
  children: ReactNode;
  /** Texto pequeno no rodapé (ex.: "Escolha 2"). */
  footer?: string;
}

/** Carta 2D genérica (usada na mão do jogador e em telas 2D). */
export function Card({ variant, children, footer }: CardProps) {
  return (
    <article className={`${styles.card} ${styles[variant]}`}>
      <p className={styles.text}>{children}</p>
      <footer className={styles.footer}>
        <span>Cartas Contra a Humanidade</span>
        {footer && <strong>{footer}</strong>}
      </footer>
    </article>
  );
}
