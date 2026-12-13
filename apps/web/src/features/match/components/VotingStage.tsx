import { Button } from '@/shared/ui';
import { votesLabel, votingStatus, type JudgingPhase } from '../matchView';
import { AnswerCard } from './AnswerCard';
import { StageLayout } from './StageLayout';
import styles from './VotingStage.module.css';

interface VotingStageProps {
  phase: JudgingPhase;
  /** Resposta marcada antes de confirmar o voto (compartilhada com a mesa 3D). */
  chosen: number | null;
  onChoose: (answerIndex: number) => void;
  onVote: (answerIndex: number) => void;
}

/** "Deus Está Morto" (RC-03): sem Czar, todos votam na melhor resposta, menos na própria. */
export function VotingStage({ phase, chosen, onChoose, onVote }: VotingStageProps) {
  const canChoose = phase.canVote && phase.yourVote === null;
  const marked = phase.yourVote ?? chosen;

  return (
    <StageLayout blackCard={phase.blackCard} status={votingStatus(phase)}>
      <ol className={styles.answers}>
        {phase.answers.map((answer, index) => {
          const isOwn = index === phase.yourAnswerIndex;
          return (
            // As respostas ficam sempre na mesma posição (a ordem é sorteada pelo anfitrião).
            <li key={index}>
              <AnswerCard
                blackCard={phase.blackCard}
                cards={answer?.cards ?? null}
                isHighlighted={marked === index}
                caption={isOwn ? 'Sua resposta' : undefined}
                onSelect={canChoose && !isOwn ? () => onChoose(index) : undefined}
              />
            </li>
          );
        })}
      </ol>

      <p className={styles.progress}>{votesLabel(phase.votedIds.length)} até agora</p>
      {canChoose && (
        <Button disabled={chosen === null} onClick={() => chosen !== null && onVote(chosen)}>
          Votar nesta resposta
        </Button>
      )}
    </StageLayout>
  );
}
