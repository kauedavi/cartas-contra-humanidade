import { lazy, Suspense, useState } from 'react';
import type { Skin } from '@cah/customization';
import type { GameError, PlayerId, PlayerView, WhiteCard } from '@cah/engine';
import { isHostSession, type GameSession } from '@cah/protocol';
import {
  ErrorToast,
  Scoreboard,
  TopBar,
  useLoweredHand,
  usePresence,
  useViewMode,
} from '@/shared/match';
import { useSessionControl } from '@/shared/session';
import { useSocialActivity } from '@/shared/social';
import { GAME_ERROR_TEXT } from '@/shared/text/messages';
import { usePrefersReducedMotion } from '@/shared/ui';
import { CinematicCaption } from './components/CinematicCaption';
import { FanHand } from './components/FanHand';
import { Hand } from './components/Hand';
import { HandPrompt } from './components/HandPrompt';
import { HandSwapControls } from './components/HandSwapControls';
import { RebootControls } from './components/RebootControls';
import { RoundBadge } from './components/RoundBadge';
import { RoundInfo } from './components/RoundInfo';
import { RoundStage } from './components/RoundStage';
import { SkipCinematic } from './components/SkipCinematic';
import { czarIdOf, deadlineOf, hasSubmitted, nameOf, roundNumberOf, roundRole } from './matchView';
import { captionFor } from './table/cinematicCaption';
import type { CardAction } from './table/tableLayout';
import { useCinematic } from './table/useCinematic';
import { useAnswerChoice } from './useAnswerChoice';
import { useCardSelection } from './useCardSelection';
import { useHandSwap } from './useHandSwap';
import { useMatchSounds } from './useMatchSounds';
import { useReboot } from './useReboot';
import styles from './MatchScreen.module.css';

// O 3D (Three.js) é pesado: só é baixado quando a partida começa, não na tela inicial.
const MatchTable3D = lazy(() =>
  import('./table/MatchTable3D').then((module) => ({ default: module.MatchTable3D })),
);

/** Tecla que larga as cartas na mesa ou pega de volta (RE-07); o botão do leque mostra a mesma. */
const HAND_KEY = 'c';

interface MatchScreenProps {
  session: GameSession;
  view: PlayerView;
  skins: Readonly<Record<PlayerId, Skin>>;
  clockOffsetMs: number;
  lastError: GameError | null;
  /** Jogador que é o anfitrião (marcado no placar), se já se sabe. */
  hostId: PlayerId | null;
}

/**
 * Partida em andamento. No modo 3D, a mesa ocupa a tela e a interface 2D fica por cima
 * (RV-03); no modo 2D (PCs fracos ou sem WebGL), só a interface.
 */
export function MatchScreen({
  session,
  view,
  skins,
  clockOffsetMs,
  lastError,
  hostId,
}: MatchScreenProps) {
  const { end } = useSessionControl();
  const host = isHostSession(session) ? session : null;
  const { phase } = view;
  const viewMode = useViewMode();
  const is3D = viewMode.mode === '3d';
  const isReducedMotion = usePrefersReducedMotion();
  const { cinematic, skip } = useCinematic(phase, is3D && !isReducedMotion);
  const [isPanelOpen, setPanelOpen] = useState(true);
  const activity = useSocialActivity(session);
  useMatchSounds(view);

  const role = roundRole(view);
  // Fica aqui (e não no leque) para ser lembrado quando a mão some durante as cenas.
  const hand3D = useLoweredHand(session, view.playerId, {
    key: HAND_KEY,
    isEnabled: is3D && role !== 'czar',
  });
  const isHandLowered = hand3D.isLowered;
  const round = roundNumberOf(phase) ?? 0;
  const pick = phase.kind === 'playing' ? phase.blackCard.pick : 1;
  const selection = useCardSelection(round, pick);
  const answerChoice = useAnswerChoice(round);
  const selectedCards = selection.selected.flatMap((id): WhiteCard[] => {
    const card = view.hand.find((c) => c.id === id);
    return card ? [card] : [];
  });
  const isChoosingCards = phase.kind === 'playing' && role === 'player' && !hasSubmitted(view);
  const czarId = czarIdOf(phase);
  // O boneco segura o leque enquanto o jogador olha a mão; abaixou as cartas, elas vão para a mesa.
  const presence = usePresence(session, view.playerId, {
    isHoldingCards: role !== 'czar' && !cinematic && (!is3D || !isHandLowered),
    tracksPointer: is3D && !cinematic,
  });
  const reboot = useReboot(session, view);
  const handSwap = useHandSwap(session, view);
  // Trocando cartas ("Reiniciar o Universo" ou "Trocar cartas"), a mão marca as cartas a trocar.
  const exchange = reboot.isActive ? reboot : handSwap.isActive ? handSwap : null;
  const handPick = exchange ?? (isChoosingCards ? selection : null);
  const hand = {
    cards: view.hand,
    selected: handPick?.selected ?? [],
    onToggle: handPick?.toggle,
  };

  function playSelected() {
    session.send({ game: 'cah', type: 'playCards', cardIds: [...selection.selected] });
    selection.clear();
  }

  /** Para marcar as cartas a trocar, a mão em leque precisa estar levantada. */
  function raiseHandThen(start: () => void) {
    return () => {
      if (isHandLowered) hand3D.toggle();
      start();
    };
  }

  function handleCardAction(action: CardAction) {
    if (action.kind === 'reveal') session.send({ game: 'cah', type: 'revealNext' });
    else answerChoice.choose(action.answerIndex);
  }

  const stage = (
    <RoundStage
      view={view}
      role={role}
      czarName={czarId ? nameOf(view.players, czarId) : ''}
      selectedCards={selectedCards}
      chosenAnswer={answerChoice.chosen}
      onPlay={playSelected}
      onChooseAnswer={answerChoice.choose}
      onRevealNext={() => session.send({ game: 'cah', type: 'revealNext' })}
      onConfirmWinner={(answerIndex) =>
        session.send({ game: 'cah', type: 'chooseWinner', answerIndex })
      }
      onVote={(answerIndex) => session.send({ game: 'cah', type: 'vote', answerIndex })}
      onBackToLobby={host ? () => host.command({ type: 'resetToLobby' }) : undefined}
    />
  );

  return (
    <div className={is3D ? styles.layout3d : styles.layout}>
      {is3D && (
        <Suspense fallback={<p className={styles.loading}>Montando a mesa 3D…</p>}>
          <MatchTable3D
            view={view}
            skins={skins}
            chosenAnswer={answerChoice.chosen}
            cinematic={cinematic}
            readPresence={presence.read}
            activity={activity}
            onCardAction={handleCardAction}
          />
        </Suspense>
      )}
      <TopBar
        deadline={deadlineOf(view.phase)}
        clockOffsetMs={clockOffsetMs}
        isHost={host !== null}
        onLeave={end}
        viewToggle={
          viewMode.canToggle ? { mode: viewMode.mode, onToggle: viewMode.toggle } : undefined
        }
      >
        <RoundInfo view={view} />
      </TopBar>
      {is3D ? (
        <section className={styles.panel} aria-label="Rodada">
          <button
            type="button"
            className={styles.panelToggle}
            aria-expanded={isPanelOpen}
            onClick={() => setPanelOpen(!isPanelOpen)}
          >
            {isPanelOpen ? 'Esconder painel ▴' : 'Mostrar painel ▾'}
          </button>
          {isPanelOpen && <div className={styles.panelBody}>{stage}</div>}
        </section>
      ) : (
        <main className={styles.stage}>{stage}</main>
      )}
      <Scoreboard
        players={view.players}
        playerId={view.playerId}
        host={host}
        hostId={hostId}
        renderBadge={(player) => <RoundBadge view={view} player={player} />}
      />
      {/* O Czar não joga nesta rodada: esconder a mão deixa a tela focada na carta preta e nas respostas. */}
      {role !== 'czar' && !is3D && (
        <div className={styles.hand}>
          {reboot.isAvailable && !handSwap.isActive && <RebootControls reboot={reboot} />}
          {!reboot.isActive && <HandSwapControls swap={handSwap} />}
          <Hand {...hand} />
        </div>
      )}
      {/* No 3D, a mão em leque sai de cena durante o cinema e volta quando a câmera retorna ao lugar. */}
      {role !== 'czar' && is3D && !cinematic && (
        <div className={styles.fan}>
          {reboot.isAvailable && !handSwap.isActive && (
            <RebootControls reboot={{ ...reboot, start: raiseHandThen(reboot.start) }} />
          )}
          {!reboot.isActive && (
            <HandSwapControls swap={{ ...handSwap, start: raiseHandThen(handSwap.start) }} />
          )}
          {isChoosingCards && (
            <HandPrompt
              pick={pick}
              missing={pick - selection.selected.length}
              onPlay={playSelected}
            />
          )}
          <FanHand
            {...hand}
            isLowered={isHandLowered}
            onToggleLowered={hand3D.toggle}
            onHover={presence.setHover}
          />
        </div>
      )}
      {cinematic && (
        <div className={styles.cinema}>
          <CinematicCaption key={cinematic.key} caption={captionFor(cinematic, view)} />
          <SkipCinematic onSkip={skip} />
        </div>
      )}
      {lastError && <ErrorToast key={lastError} message={GAME_ERROR_TEXT[lastError]} />}
    </div>
  );
}
