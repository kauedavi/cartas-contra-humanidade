import { Button } from '@/shared/ui';
import type { JudgingPhase, RoundRole } from '../matchView';
import { AnswerCard } from './AnswerCard';
import { StageLayout } from './StageLayout';
import styles from './JudgingStage.module.css';

interface JudgingStageProps {
  phase: JudgingPhase;
  role: RoundRole;
  czarName: string;
  /** Resposta marcada pelo Czar (compartilhada com a mesa 3D). */
  chosen: number | null;
  onChoose: (answerIndex: number) => void;
  onRevealNext: () => void;
  onChooseWinner: (answerIndex: number) => void;
}

/** Julgamento: o Czar revela as respostas anônimas uma a uma e escolhe a vencedora (RJ-05, RJ-06). */
export function JudgingStage({
  phase,
  role,
  czarName,
  chosen,
  onChoose,
  onRevealNext,
  onChooseWinner,
}: JudgingStageProps) {
  const isCzar = role === 'czar';
  const allRevealed = phase.revealedCount === phase.answers.length;
  const canChoose = isCzar && allRevealed;

  return (
    <StageLayout blackCard={phase.blackCard} status={judgingStatus(isCzar, allRevealed, czarName)}>
      <ol className={styles.answers}>
        {phase.answers.map((answer, index) => (
          // As respostas ficam sempre na mesma posição (a ordem é sorteada pelo anfitrião).
          <li key={index}>
            <AnswerCard
              blackCard={phase.blackCard}
              cards={answer?.cards ?? null}
              isHighlighted={chosen === index}
              onSelect={canChoose ? () => onChoose(index) : undefined}
            />
          </li>
        ))}
      </ol>

      {isCzar && !allRevealed && (
        <Button onClick={onRevealNext}>
          Revelar resposta {phase.revealedCount + 1} de {phase.answers.length}
        </Button>
      )}
      {canChoose && (
        <Button
          disabled={chosen === null}
          onClick={() => chosen !== null && onChooseWinner(chosen)}
        >
          Escolher esta resposta
        </Button>
      )}
    </StageLayout>
  );
}

function judgingStatus(isCzar: boolean, allRevealed: boolean, czarName: string): string {
  if (!isCzar) return `${czarName} está lendo as respostas…`;
  return allRevealed
    ? 'Escolha a resposta mais engraçada.'
    : 'Revele as respostas uma a uma e leia em voz alta.';
}
