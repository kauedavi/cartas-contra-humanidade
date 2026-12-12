import type { ReactNode } from 'react';
import type { BlackCard, WhiteCard } from '@cah/engine';
import { Card, FilledSentence } from '@/shared/ui';
import styles from './StageLayout.module.css';

interface StageLayoutProps {
  blackCard: BlackCard;
  /** Respostas encaixadas na carta preta (prévia da sua escolha ou a vencedora). */
  preview?: readonly WhiteCard[];
  /** Frase curta sobre o que está acontecendo ("Escolha 2 cartas"...). */
  status: ReactNode;
  children?: ReactNode;
}

/** Palco central de uma rodada: carta preta à esquerda, situação e ações à direita. */
export function StageLayout({ blackCard, preview, status, children }: StageLayoutProps) {
  return (
    <div className={styles.stage}>
      <Card variant="black" footer={blackCard.pick > 1 ? `Escolha ${blackCard.pick}` : undefined}>
        <FilledSentence blackCard={blackCard} answers={preview} />
      </Card>
      <div className={styles.content}>
        <p className={styles.status} role="status">
          {status}
        </p>
        {children}
      </div>
    </div>
  );
}
