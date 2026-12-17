import { lazy, Suspense } from 'react';
import type { Skin } from '@cah/customization';
import type { UnoError } from '@cah/engine-uno';
import { isHostSession, type GameSession, type UnoView } from '@cah/protocol';
import {
  ErrorToast,
  Scoreboard,
  TopBar,
  nameOf,
  useLoweredHand,
  usePresence,
  useViewMode,
  useViewSounds,
} from '@/shared/match';
import { useSessionControl } from '@/shared/session';
import { useSocialActivity } from '@/shared/social';
import { UNO_ERROR_TEXT } from '@/shared/text/messages';
import { usePrefersReducedMotion } from '@/shared/ui';
import { ChainPrompt } from './components/ChainPrompt';
import { ColorPicker } from './components/ColorPicker';
import { GiftPicker } from './components/GiftPicker';
import { DeckSwapGhost } from './components/DeckSwapGhost';
import { HandResult } from './components/HandResult';
import { LastPlay } from './components/LastPlay';
import { SunFanHand } from './components/SunFanHand';
import { SunHand } from './components/SunHand';
import { TableCenter } from './components/TableCenter';
import { TableEffects } from './components/TableEffects';
import { TargetPicker } from './components/TargetPicker';
import { TurnActions } from './components/TurnActions';
import { TurnGlow } from './components/TurnGlow';
import { TurnInfo } from './components/TurnInfo';
import { TurnStatus } from './components/TurnStatus';
import { UnoBadge } from './components/UnoBadge';
import { desperateIdOf, stackHeatOf, type QuakeLevel } from './stackHeat';
import { turnOf } from './unoMatchView';
import { unoSoundsBetween } from './unoSounds';
import { useDeckSwapCutscene } from './useDeckSwapCutscene';
import { useUnoPlay } from './useUnoPlay';
import styles from './UnoMatchScreen.module.css';

// O 3D (Three.js) é pesado: só é baixado quando a mesa aparece de fato.
const UnoTable3D = lazy(() =>
  import('./table/UnoTable3D').then((module) => ({ default: module.UnoTable3D })),
);

/** Tecla que larga as cartas na mesa ou pega de volta (RE-07). No SUN, o C já compra. */
const HAND_KEY = 'm';

/** No 2D, o centro da mesa treme junto com o acúmulo (no 3D, quem treme é o quarto). */
const QUAKE_CLASS: Readonly<Record<QuakeLevel, string>> = {
  none: '',
  light: styles.quakeLight ?? '',
  strong: styles.quakeStrong ?? '',
};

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
 * erro, a presença, os sons e as cartas largadas na mesa (RE-07) são os mesmos do CAH.
 * Na sua vez, as bordas da tela brilham na cor da mesa (a sua aura).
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
  const ghost = useDeckSwapCutscene(view);
  const hand3D = useLoweredHand(session, view.playerId, { key: HAND_KEY, isEnabled: is3D });
  // O boneco segura o leque enquanto há cartas na mão, a não ser que as tenha largado na mesa.
  // No 3D, o olhar segue o mouse.
  const presence = usePresence(session, view.playerId, {
    isHoldingCards: view.hand.length > 0 && (!is3D || !hand3D.isLowered),
    tracksPointer: is3D,
  });
  const heat = stackHeatOf(view);
  const isMyTurn = turn?.currentId === view.playerId;
  const onBackToLobby = host ? () => host.command({ type: 'resetToLobby' }) : undefined;

  const selectedIds = play.chain?.cards.map((card) => card.id);
  const chainPrompt = play.chain && (
    <ChainPrompt
      cards={play.chain.cards}
      onConfirm={play.chain.onConfirm}
      onCancel={play.chain.onCancel}
    />
  );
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
      <TurnGlow
        color={isMyTurn && turn ? turn.color : null}
        isPanicking={desperateIdOf(heat) === view.playerId}
      />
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
          {turn ? (
            <div className={styles.panelTurn}>
              <LastPlay view={view} turn={turn} size="compact" />
              <TurnStatus turn={turn} />
              <TableEffects view={view} turn={turn} />
            </div>
          ) : (
            <Stage view={view} onBackToLobby={onBackToLobby} />
          )}
        </section>
      ) : (
        <main className={`${styles.stage} ${QUAKE_CLASS[heat?.quake ?? 'none']}`}>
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
          {chainPrompt}
          <SunFanHand
            cards={view.hand}
            playableIds={play.playableIds}
            selectedIds={selectedIds}
            onPlay={play.play}
            isLowered={hand3D.isLowered}
            onToggleLowered={hand3D.toggle}
            toggleKey={HAND_KEY}
            onHover={presence.setHover}
          />
        </div>
      ) : (
        <div className={styles.hand}>
          {actions}
          {chainPrompt}
          <SunHand
            cards={view.hand}
            playableIds={play.playableIds}
            selectedIds={selectedIds}
            onPlay={play.play}
            onHover={presence.setHover}
          />
        </div>
      )}

      {play.wildCard && (
        <ColorPicker card={play.wildCard} onChoose={play.chooseColor} onCancel={play.cancel} />
      )}
      {play.targetRequest && (
        <TargetPicker
          card={play.targetRequest.card}
          kind={play.targetRequest.kind}
          targets={play.targetRequest.targets}
          onChoose={play.chooseTarget}
          onCancel={play.cancel}
        />
      )}
      {play.giftRequest && (
        <GiftPicker
          count={play.giftRequest.count}
          options={play.giftRequest.options}
          onChoose={play.chooseGifts}
          onCancel={play.cancel}
        />
      )}
      {ghost.appearance !== null && <DeckSwapGhost key={ghost.appearance} onEnd={ghost.dismiss} />}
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
