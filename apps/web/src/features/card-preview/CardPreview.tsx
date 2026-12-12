import { fillBlackCard } from '@cah/engine';
import { Card } from '@/shared/ui';
import { useRandomRound } from './useRandomRound';
import styles from './CardPreview.module.css';

/** Prévia da etapa 0: mostra uma combinação aleatória para validar baralho + motor + UI. */
export function CardPreview() {
  const { round, redraw } = useRandomRound();
  const segments = fillBlackCard(round.black, round.answers);

  return (
    <section className={styles.preview} aria-label="Prévia de combinação de cartas">
      <div className={styles.cards}>
        <Card
          variant="black"
          footer={round.black.pick > 1 ? `Escolha ${round.black.pick}` : undefined}
        >
          {round.black.text}
        </Card>
        {round.answers.map((answer) => (
          <Card key={answer.id} variant="white">
            {answer.text}
          </Card>
        ))}
      </div>

      <p className={styles.sentence} aria-live="polite">
        {segments.map((segment, index) =>
          segment.fromAnswer ? (
            <mark key={index} className={styles.answer}>
              {segment.text}
            </mark>
          ) : (
            <span key={index}>{segment.text}</span>
          ),
        )}
      </p>

      <button type="button" className={styles.button} onClick={redraw}>
        Sortear outra
      </button>
    </section>
  );
}
