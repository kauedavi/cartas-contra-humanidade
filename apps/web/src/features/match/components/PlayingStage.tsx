import type { WhiteCard } from '@cah/engine';
import { Button } from '@/shared/ui';
import { playButtonLabel, type PlayingPhase, type RoundRole } from '../matchView';
import { StageLayout } from './StageLayout';
import styles from './PlayingStage.module.css';

interface PlayingStageProps {
  phase: PlayingPhase;
  role: RoundRole;
  /** Nome do Czar (vazio sem Czar, no estilo "Deus Está Morto"). */
  czarName: string;
  /** Cartas que você está escolhendo, já na ordem de leitura. */
  selectedCards: readonly WhiteCard[];
  onPlay: () => void;
}

/** Fase em que os jogadores escolhem as cartas brancas (RJ-03). */
export function PlayingStage({ phase, role, czarName, selectedCards, onPlay }: PlayingStageProps) {
  const { blackCard, yourSubmission, submittedIds, participants } = phase;
  const progress = `${submittedIds.length} de ${participants.length} já jogaram`;
  const missing = blackCard.pick - selectedCards.length;

  if (role === 'czar') {
    return (
      <StageLayout
        blackCard={blackCard}
        status="Você é o Czar! Leia a carta em voz alta e espere as respostas."
      >
        <p className={styles.progress}>{progress}</p>
      </StageLayout>
    );
  }

  if (role === 'spectator') {
    return (
      <StageLayout
        blackCard={blackCard}
        status="Você entra na próxima rodada. Por enquanto, assista!"
      >
        <p className={styles.progress}>{progress}</p>
      </StageLayout>
    );
  }

  if (yourSubmission) {
    return (
      <StageLayout
        blackCard={blackCard}
        preview={yourSubmission}
        status={
          czarName
            ? `Resposta enviada! Esperando os outros jogadores e o Czar ${czarName}.`
            : 'Resposta enviada! Esperando os outros jogadores.'
        }
      >
        <p className={styles.progress}>{progress}</p>
      </StageLayout>
    );
  }

  return (
    <StageLayout
      blackCard={blackCard}
      preview={selectedCards}
      status={
        blackCard.pick === 1
          ? 'Escolha a carta mais engraçada da sua mão.'
          : `Escolha ${blackCard.pick} cartas, na ordem em que devem ser lidas.`
      }
    >
      <div className={styles.actions}>
        <Button disabled={missing !== 0} onClick={onPlay}>
          {playButtonLabel(missing)}
        </Button>
        <span className={styles.progress}>{progress}</span>
      </div>
    </StageLayout>
  );
}
