import type { AttributedAnswer, PlayerId, PublicPlayer } from '@cah/engine';
import { Button } from '@/shared/ui';
import { nameOf, rankPlayers, votesLabel, type ResultPhase } from '../matchView';
import { AnswerCard } from './AnswerCard';
import { StageLayout } from './StageLayout';
import styles from './ResultStage.module.css';

interface ResultStageProps {
  phase: ResultPhase;
  players: readonly PublicPlayer[];
  /** Jogador local: se ele venceu, o título diz "Você". */
  playerId: PlayerId;
  /** Presente só no anfitrião: começa uma nova partida no fim do jogo. */
  onNewGame?: () => void;
}

/** Fim da rodada (ou da partida): vencedora em destaque e autoria de todas as respostas (RJ-06). */
export function ResultStage({ phase, players, playerId, onNewGame }: ResultStageProps) {
  const { result } = phase;
  const isGameOver = phase.kind === 'gameOver';
  const winnerName = result.winnerId === playerId ? 'Você' : nameOf(players, result.winnerId);
  const winning = result.answers.find((answer) => answer.playerId === result.winnerId);
  // Sem Czar ("Deus Está Morto"), a vencedora saiu da votação: mostra os votos de cada uma.
  const hasVotes = result.czarId === null;

  return (
    <StageLayout
      blackCard={result.blackCard}
      preview={winning?.cards}
      status={
        isGameOver ? `🎉 ${winnerName} venceu a partida!` : `🏆 ${winnerName} ganhou a rodada!`
      }
    >
      {isGameOver && <FinalRanking players={players} />}

      <ul className={styles.answers} aria-label="Respostas da rodada">
        {result.answers.map((answer) => (
          <li key={answer.playerId}>
            <AnswerCard
              blackCard={result.blackCard}
              cards={answer.cards}
              isHighlighted={answer.playerId === result.winnerId}
              caption={answerCaption(answer, result.winnerId, hasVotes, players)}
            />
          </li>
        ))}
      </ul>

      {!isGameOver && <p className={styles.hint}>A próxima rodada começa em instantes…</p>}
      {isGameOver &&
        (onNewGame ? (
          <Button onClick={onNewGame}>Nova partida (voltar ao lobby)</Button>
        ) : (
          <p className={styles.hint}>Esperando o anfitrião começar uma nova partida…</p>
        ))}
    </StageLayout>
  );
}

/** Autor da resposta (com troféu se venceu) e, na votação, quantos votos ela teve. */
function answerCaption(
  answer: AttributedAnswer,
  winnerId: PlayerId,
  hasVotes: boolean,
  players: readonly PublicPlayer[],
): string {
  const trophy = answer.playerId === winnerId ? '🏆 ' : '';
  const votes = hasVotes ? ` · ${votesLabel(answer.votes)}` : '';
  return `${trophy}${nameOf(players, answer.playerId)}${votes}`;
}

function FinalRanking({ players }: { players: readonly PublicPlayer[] }) {
  return (
    <ol className={styles.ranking} aria-label="Classificação final">
      {rankPlayers(players).map((player) => (
        <li key={player.id}>
          <strong>{player.name}</strong> — {player.score} {player.score === 1 ? 'ponto' : 'pontos'}
        </li>
      ))}
    </ol>
  );
}
