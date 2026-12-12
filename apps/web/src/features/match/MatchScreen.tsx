import { MIN_PLAYERS, type GameError, type PlayerView, type WhiteCard } from '@cah/engine';
import { isHostSession, type GameSession } from '@cah/protocol';
import { useSessionControl } from '@/shared/session';
import { GAME_ERROR_TEXT } from '@/shared/text/messages';
import { Button } from '@/shared/ui';
import { ErrorToast } from './components/ErrorToast';
import { Hand } from './components/Hand';
import { JudgingStage } from './components/JudgingStage';
import { PlayingStage } from './components/PlayingStage';
import { ResultStage } from './components/ResultStage';
import { Scoreboard } from './components/Scoreboard';
import { TopBar } from './components/TopBar';
import { czarIdOf, hasSubmitted, nameOf, roundNumberOf, roundRole } from './matchView';
import { useCardSelection } from './useCardSelection';
import styles from './MatchScreen.module.css';

interface MatchScreenProps {
  session: GameSession;
  view: PlayerView;
  clockOffsetMs: number;
  lastError: GameError | null;
}

/** Partida em andamento (interface 2D): topo, palco da rodada, placar e mão de cartas. */
export function MatchScreen({ session, view, clockOffsetMs, lastError }: MatchScreenProps) {
  const { end } = useSessionControl();
  const host = isHostSession(session) ? session : null;
  const { phase } = view;

  const role = roundRole(view);
  const round = roundNumberOf(phase) ?? 0;
  const pick = phase.kind === 'playing' ? phase.blackCard.pick : 1;
  const selection = useCardSelection(round, pick);
  const selectedCards = selection.selected.flatMap((id): WhiteCard[] => {
    const card = view.hand.find((c) => c.id === id);
    return card ? [card] : [];
  });
  const isChoosingCards = phase.kind === 'playing' && role === 'player' && !hasSubmitted(view);
  const czarId = czarIdOf(phase);
  const czarName = czarId ? nameOf(view.players, czarId) : '';

  function playSelected() {
    session.send({ type: 'playCards', cardIds: [...selection.selected] });
    selection.clear();
  }

  function renderStage() {
    switch (phase.kind) {
      case 'playing':
        return (
          <PlayingStage
            phase={phase}
            role={role}
            czarName={czarName}
            selectedCards={selectedCards}
            onPlay={playSelected}
          />
        );
      case 'judging':
        return (
          <JudgingStage
            key={phase.roundNumber}
            phase={phase}
            role={role}
            czarName={czarName}
            onRevealNext={() => session.send({ type: 'revealNext' })}
            onChooseWinner={(answerIndex) => session.send({ type: 'chooseWinner', answerIndex })}
          />
        );
      case 'roundOver':
      case 'gameOver':
        return (
          <ResultStage
            phase={phase}
            players={view.players}
            onNewGame={host ? () => host.command({ type: 'resetToLobby' }) : undefined}
          />
        );
      case 'waitingForPlayers':
      case 'lobby':
        return (
          <div className={styles.waiting} role="status">
            <p>Faltam jogadores conectados para continuar a partida (mínimo de {MIN_PLAYERS}).</p>
            <p className={styles.hint}>Ela volta sozinha quando alguém entrar ou reconectar.</p>
            {host && (
              <Button variant="secondary" onClick={() => host.command({ type: 'resetToLobby' })}>
                Voltar ao lobby
              </Button>
            )}
          </div>
        );
    }
  }

  return (
    <div className={styles.layout}>
      <TopBar view={view} clockOffsetMs={clockOffsetMs} isHost={host !== null} onLeave={end} />
      <main className={styles.stage}>{renderStage()}</main>
      <Scoreboard view={view} host={host} />
      <div className={styles.hand}>
        <Hand
          cards={view.hand}
          selected={isChoosingCards ? selection.selected : []}
          onToggle={isChoosingCards ? selection.toggle : undefined}
        />
      </div>
      {lastError && <ErrorToast key={lastError} message={GAME_ERROR_TEXT[lastError]} />}
    </div>
  );
}
