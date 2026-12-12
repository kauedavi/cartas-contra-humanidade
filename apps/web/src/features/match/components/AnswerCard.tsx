import type { ReactNode } from 'react';
import type { BlackCard, WhiteCard } from '@cah/engine';
import { FilledSentence } from '@/shared/ui';
import styles from './AnswerCard.module.css';

interface AnswerCardProps {
  blackCard: BlackCard;
  /** `null` = resposta ainda virada para baixo. */
  cards: readonly WhiteCard[] | null;
  /** Destaque (resposta escolhida pelo Czar ou vencedora). */
  isHighlighted?: boolean;
  /** Texto abaixo da frase (ex.: quem jogou). */
  caption?: ReactNode;
  /** Com `onSelect`, a resposta vira um botão (o Czar escolhendo). */
  onSelect?: () => void;
}

/** Uma resposta da rodada, mostrada como a frase completa montada (RJ-05). */
export function AnswerCard({
  blackCard,
  cards,
  isHighlighted,
  caption,
  onSelect,
}: AnswerCardProps) {
  const className = isHighlighted ? styles.highlighted : styles.answer;

  if (!cards) {
    return (
      <div className={styles.hidden} role="img" aria-label="Resposta ainda escondida">
        ?
      </div>
    );
  }

  const content = (
    <>
      <span className={styles.sentence}>
        <FilledSentence blackCard={blackCard} answers={cards} />
      </span>
      {caption && <span className={styles.caption}>{caption}</span>}
    </>
  );

  return onSelect ? (
    <button type="button" className={className} aria-pressed={isHighlighted} onClick={onSelect}>
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
}
