import { useId, type ReactNode } from 'react';
import styles from './LobbyPanel.module.css';

interface LobbyPanelProps {
  title: string;
  /** Linha menor embaixo do título (ex.: "Modo de jogo"). */
  subtitle?: string;
  /** Emoji decorativo à esquerda do título (não é lido por leitores de tela). */
  icon?: string;
  /** Cor da moldura do título: ciano ou rosa, como no letreiro da sala. */
  tone?: 'accent' | 'pink';
  children: ReactNode;
}

/**
 * Coluna do lobby com o título numa plaquinha neon. O conteúdo ocupa a altura que sobra;
 * as listas longas lá dentro rolam sozinhas (com a roda do mouse), sem esticar a tela.
 */
export function LobbyPanel({ title, subtitle, icon, tone = 'pink', children }: LobbyPanelProps) {
  const titleId = useId();
  return (
    <section className={styles.panel} aria-labelledby={titleId}>
      <header className={`${styles.plate} ${styles[tone]}`}>
        {icon && (
          <span className={styles.icon} aria-hidden="true">
            {icon}
          </span>
        )}
        <span className={styles.titles}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
        </span>
      </header>
      <div className={styles.body}>{children}</div>
    </section>
  );
}
