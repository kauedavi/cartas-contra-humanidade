import { fillBlackCard, type BlackCard, type WhiteCard } from '@cah/engine';
import styles from './FilledSentence.module.css';

export interface FilledSentenceProps {
  blackCard: BlackCard;
  /** Cartas brancas na ordem de leitura. Sem respostas, mostra as lacunas vazias. */
  answers?: readonly WhiteCard[];
}

/** Frase da carta preta com as respostas encaixadas e destacadas (RJ-05). */
export function FilledSentence({ blackCard, answers = [] }: FilledSentenceProps) {
  const segments = fillBlackCard(blackCard, answers);
  return (
    <>
      {segments.map((segment, index) =>
        // A lista é recalculada inteira a cada render e nunca muda de ordem: o índice basta.
        segment.fromAnswer ? (
          <mark key={index} className={styles.answer}>
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  );
}
