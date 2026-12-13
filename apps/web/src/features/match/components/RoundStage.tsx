import { MIN_PLAYERS, type PlayerView, type WhiteCard } from '@cah/engine';
import { Button } from '@/shared/ui';
import type { RoundRole } from '../matchView';
import { JudgingStage } from './JudgingStage';
import { PlayingStage } from './PlayingStage';
import { ResultStage } from './ResultStage';
import { VotingStage } from './VotingStage';
import styles from './RoundStage.module.css';

interface RoundStageProps {
  view: PlayerView;
  role: RoundRole;
  czarName: string;
  /** Cartas que o jogador marcou na mão (prévia na carta preta). */
  selectedCards: readonly WhiteCard[];
  /** Resposta marcada pelo Czar no julgamento. */
  chosenAnswer: number | null;
  onPlay: () => void;
  onChooseAnswer: (answerIndex: number) => void;
  onRevealNext: () => void;
  onConfirmWinner: (answerIndex: number) => void;
  /** "Deus Está Morto": confirma o voto. */
  onVote: (answerIndex: number) => void;
  /** Só o anfitrião: volta todos ao lobby. */
  onBackToLobby?: () => void;
}

/** Palco da rodada: mostra a etapa certa (jogando, julgando, resultado ou esperando gente). */
export function RoundStage({
  view,
  role,
  czarName,
  selectedCards,
  chosenAnswer,
  onPlay,
  onChooseAnswer,
  onRevealNext,
  onConfirmWinner,
  onVote,
  onBackToLobby,
}: RoundStageProps) {
  const { phase } = view;
  switch (phase.kind) {
    case 'playing':
      return (
        <PlayingStage
          phase={phase}
          role={role}
          czarName={czarName}
          selectedCards={selectedCards}
          onPlay={onPlay}
        />
      );
    case 'judging':
      if (phase.czarId === null) {
        return (
          <VotingStage
            phase={phase}
            chosen={chosenAnswer}
            onChoose={onChooseAnswer}
            onVote={onVote}
          />
        );
      }
      return (
        <JudgingStage
          phase={phase}
          role={role}
          czarName={czarName}
          chosen={chosenAnswer}
          onChoose={onChooseAnswer}
          onRevealNext={onRevealNext}
          onChooseWinner={onConfirmWinner}
        />
      );
    case 'roundOver':
    case 'gameOver':
      return (
        <ResultStage
          phase={phase}
          players={view.players}
          playerId={view.playerId}
          onNewGame={onBackToLobby}
        />
      );
    case 'waitingForPlayers':
    case 'lobby':
      return (
        <div className={styles.waiting} role="status">
          <p>Faltam jogadores conectados para continuar a partida (mínimo de {MIN_PLAYERS}).</p>
          <p className={styles.hint}>Ela volta sozinha quando alguém entrar ou reconectar.</p>
          {onBackToLobby && (
            <Button variant="secondary" onClick={onBackToLobby}>
              Voltar ao lobby
            </Button>
          )}
        </div>
      );
  }
}
