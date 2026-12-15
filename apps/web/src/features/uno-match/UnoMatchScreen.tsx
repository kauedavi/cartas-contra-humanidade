import { lazy, Suspense } from 'react';
import type { Skin } from '@cah/customization';
import type { UnoError } from '@cah/engine-uno';
import { isHostSession, type GameSession, type UnoView } from '@cah/protocol';
import {
  ErrorToast,
  Scoreboard,
  TopBar,
  nameOf,
  usePresence,
  useViewMode,
  useViewSounds,
} from '@/shared/match';
import { useSessionControl } from '@/shared/session';
import { useSocialActivity } from '@/shared/social';
import { UNO_ERROR_TEXT } from '@/shared/text/messages';
import { usePrefersReducedMotion } from '@/shared/ui';
import { ColorPicker } from './components/ColorPicker';
import { HandResult } from './components/HandResult';
import { SunFanHand } from './components/SunFanHand';
import { SunHand } from './components/SunHand';
import { TableCenter } from './components/TableCenter';
import { TargetPicker } from './components/TargetPicker';
import { TurnActions } from './components/TurnActions';
import { TurnInfo } from './components/TurnInfo';
import { TurnStatus } from './components/TurnStatus';
import { UnoBadge } from './components/UnoBadge';
import { swapTargets, turnOf } from './unoMatchView';
import { unoSoundsBetween } from './unoSounds';
import { useUnoPlay } from './useUnoPlay';
import styles from './UnoMatchScreen.module.css';

// O 3D (Three.js) é pesado: só é baixado quando a mesa aparece de fato.
const UnoTable3D = lazy(() =>
  import('./table/UnoTable3D').then((module) => ({ default: module.UnoTable3D })),
);

interface UnoMatchScreenProps {
  session: GameSession;
  view: UnoView;
  skins: Readonly<Record<string, Skin>>;
  clockOffsetMs: number;
  lastError: UnoError | null;
  /** Jogador que é o anfitrião (marcado no placar), se já se sabe. */
  hostId: string | null;
}

/**
 * Partida do SUN. No modo 3D (etapa U5), a mesa ocupa a tela e a interface fica por cima;
 * no modo 2D (PCs fracos ou sem WebGL), só a interface. A barra do topo, o placar, o aviso de
 * erro, a presença e os sons são os mesmos do CAH.
 */
export function UnoMatchScreen({
  session,
  view,
  skins,
  clockOffsetMs,
  lastError,
  hostId,
}: UnoMatchScreenProps) {
  const { end } = useSessionControl();
  const host = isHostSession(session) ? session : null;
  const turn = turnOf(view);
  const play = useUnoPlay(session, view);
  const viewMode = useViewMode();
  const is3D = viewMode.mode === '3d';
  const isReducedMotion = usePrefersReducedMotion();
  const activity = useSocialActivity(session);
  useViewSounds(view, unoSoundsBetween);
  // O boneco segura o leque enquanto há cartas na mão; no 3D, o olhar segue o mouse.
  const presence = usePresence(session, view.playerId, {
    isHoldingCards: view.hand.length > 0,
    tracksPointer: is3D,
  });
  const onBackToLobby = host ? () => host.command({ type: 'resetToLobby' }) : undefined;

  const actions = (
    <TurnActions
      onDraw={play.draw}
      drawPenalty={turn?.drawPenalty ?? 0}
      onPass={play.pass}
      onCallSun={play.callSun}
      challenge={
        play.challenge && turn?.drawFourBy
          ? { name: nameOf(view.players, turn.drawFourBy), onChallenge: play.challenge }
          : undefined
      }
      catchTarget={
        play.catchTarget
          ? {
              name: nameOf(view.players, play.catchTarget.targetId),
              onCatch: play.catchTarget.onCatch,
            }
          : undefined
      }
    />
  );

  return (
    <div className={is3D ? styles.layout3d : styles.layout}>
      {is3D && (
        <Suspense fallback={<p className={styles.loading}>Montando a mesa 3D…</p>}>
          <UnoTable3D
            view={view}
            skins={skins}
            readPresence={presence.read}
            activity={activity}
            isMotionReduced={isReducedMotion}
            onDraw={play.draw}
          />
        </Suspense>
      )}
      <TopBar
        deadline={turn?.deadline ?? null}
        clockOffsetMs={clockOffsetMs}
        isHost={host !== null}
        onLeave={end}
        viewToggle={
          viewMode.canToggle ? { mode: viewMode.mode, onToggle: viewMode.toggle } : undefined
        }
      >
        <TurnInfo view={view} />
      </TopBar>

      {is3D ? (
        <section className={styles.panel} aria-label="Mesa">
          {turn && <TurnStatus turn={turn} />}
          {!turn && <Stage view={view} onBackToLobby={onBackToLobby} />}
        </section>
      ) : (
        <main className={styles.stage}>
          {turn ? (
            <TableCenter view={view} turn={turn} onDraw={play.draw} />
          ) : (
            <Stage view={view} onBackToLobby={onBackToLobby} />
          )}
        </main>
      )}

      <Scoreboard
        players={view.players}
        playerId={view.playerId}
        host={host}
        hostId={hostId}
        renderBadge={(player) => <UnoBadge player={player} currentId={turn?.currentId ?? null} />}
      />

      {is3D ? (
        <div className={styles.fan}>
          {actions}
          <SunFanHand
            cards={view.hand}
            playableIds={play.playableIds}
            onPlay={play.play}
            onHover={presence.setHover}
          />
        </div>
      ) : (
        <div className={styles.hand}>
          {actions}
          <SunHand
            cards={view.hand}
            playableIds={play.playableIds}
            onPlay={play.play}
            onHover={presence.setHover}
          />
        </div>
      )}

      {play.wildCard && (
        <ColorPicker card={play.wildCard} onChoose={play.chooseColor} onCancel={play.cancelColor} />
      )}
      {play.swapCard && (
        <TargetPicker
          card={play.swapCard}
          targets={swapTargets(view)}
          onChoose={play.chooseTarget}
          onCancel={play.cancelTarget}
        />
      )}
      {lastError && <ErrorToast key={lastError} message={UNO_ERROR_TEXT[lastError]} />}
    </div>
  );
}

interface StageProps {
  view: UnoView;
  onBackToLobby?: () => void;
}

/** Fora da vez: o resultado no fim da mão, ou o aviso de pausa. */
function Stage({ view, onBackToLobby }: StageProps) {
  const { phase } = view;
  switch (phase.kind) {
    case 'handOver':
    case 'gameOver':
      return <HandResult view={view} result={phase} onBackToLobby={onBackToLobby} />;
    case 'waitingForPlayers':
      return (
        <p className={styles.waiting} role="status">
          A mão está pausada: esperando mais jogadores se conectarem…
        </p>
      );
    case 'turn':
    case 'lobby':
      return null;
  }
}
