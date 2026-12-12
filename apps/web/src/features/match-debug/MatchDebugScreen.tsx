import { useState } from 'react';
import { fillBlackCard, type CardId, type GameError, type PlayerView } from '@cah/engine';
import { isHostSession, type GameSession } from '@cah/protocol';
import { useSessionControl } from '@/shared/session';
import { GAME_ERROR_TEXT } from '@/shared/text/messages';
import { Button } from '@/shared/ui';
import { useCountdown } from './useCountdown';
import styles from './MatchDebugScreen.module.css';

interface MatchDebugScreenProps {
  session: GameSession;
  view: PlayerView;
  clockOffsetMs: number;
  lastError: GameError | null;
}

/**
 * TEMPORÁRIA (etapa 2): painel simples para testar a partida pela rede.
 * A interface de verdade (2D e depois 3D) substitui esta tela nas próximas etapas.
 */
export function MatchDebugScreen({
  session,
  view,
  clockOffsetMs,
  lastError,
}: MatchDebugScreenProps) {
  const { end } = useSessionControl();
  const [selected, setSelected] = useState<CardId[]>([]);
  const { phase } = view;
  const deadline = 'deadline' in phase ? phase.deadline : null;
  const secondsLeft = useCountdown(deadline, clockOffsetMs);
  const nameOf = (id: string) => view.players.find((p) => p.id === id)?.name ?? '?';
  const host = isHostSession(session) ? session : null;

  const isCzar = 'czarId' in phase && phase.czarId === view.playerId;
  const canPlay = phase.kind === 'playing' && phase.participants.includes(view.playerId);
  const pick = phase.kind === 'playing' ? phase.blackCard.pick : 1;

  function toggle(cardId: CardId) {
    setSelected((current) =>
      current.includes(cardId) ? current.filter((id) => id !== cardId) : [...current, cardId],
    );
  }

  function play() {
    session.send({ type: 'playCards', cardIds: selected });
    setSelected([]);
  }

  return (
    <main className={styles.screen}>
      <p className={styles.banner}>
        🛠️ Painel de teste da etapa 2: a interface do jogo chega na etapa 3.
      </p>

      <section className={styles.status}>
        <strong>Fase: {phase.kind}</strong>
        {'roundNumber' in phase && <span>Rodada {phase.roundNumber}</span>}
        {'czarId' in phase && <span>Czar: {nameOf(phase.czarId)}</span>}
        {secondsLeft !== null && <span>⏱ {secondsLeft}s</span>}
      </section>

      {(phase.kind === 'playing' || phase.kind === 'judging') && (
        <p className={styles.black}>{phase.blackCard.text}</p>
      )}

      {phase.kind === 'playing' && (
        <p>
          Já jogaram: {phase.submittedIds.map(nameOf).join(', ') || 'ninguém'} (
          {phase.submittedIds.length}/{phase.participants.length})
        </p>
      )}

      {phase.kind === 'judging' && (
        <ol className={styles.answers}>
          {phase.answers.map((answer, index) => (
            <li key={index}>
              {answer
                ? fillBlackCard(phase.blackCard, answer.cards)
                    .map((s) => s.text)
                    .join('')
                : '🂠 (escondida)'}
              {isCzar && phase.revealedCount === phase.answers.length && (
                <Button
                  variant="secondary"
                  onClick={() => session.send({ type: 'chooseWinner', answerIndex: index })}
                >
                  Escolher
                </Button>
              )}
            </li>
          ))}
        </ol>
      )}
      {phase.kind === 'judging' && isCzar && phase.revealedCount < phase.answers.length && (
        <Button onClick={() => session.send({ type: 'revealNext' })}>Revelar próxima</Button>
      )}

      {(phase.kind === 'roundOver' || phase.kind === 'gameOver') && (
        <p className={styles.result}>
          {phase.kind === 'gameOver' ? '🏆 Fim de jogo! ' : ''}
          Vencedor da rodada: <strong>{nameOf(phase.result.winnerId)}</strong>
        </p>
      )}

      {canPlay && phase.kind === 'playing' && !phase.submittedIds.includes(view.playerId) && (
        <section>
          <p>
            Escolha {pick} carta(s), na ordem de leitura ({selected.length}/{pick}):
          </p>
          <div className={styles.hand}>
            {view.hand.map((card) => (
              <button
                key={card.id}
                type="button"
                className={selected.includes(card.id) ? styles.selected : styles.card}
                onClick={() => toggle(card.id)}
              >
                {selected.includes(card.id) && <b>{selected.indexOf(card.id) + 1}. </b>}
                {card.text}
              </button>
            ))}
          </div>
          <Button disabled={selected.length !== pick} onClick={play}>
            Jogar
          </Button>
        </section>
      )}

      {lastError && <p className={styles.error}>{GAME_ERROR_TEXT[lastError]}</p>}

      <section className={styles.scores}>
        {view.players.map((p) => (
          <span key={p.id} className={p.connected ? undefined : styles.offline}>
            {p.name}: {p.score}
          </span>
        ))}
      </section>

      <footer className={styles.footer}>
        {host && phase.kind === 'gameOver' && (
          <Button onClick={() => host.command({ type: 'resetToLobby' })}>Voltar ao lobby</Button>
        )}
        <Button variant="secondary" onClick={end}>
          {host ? 'Fechar sala' : 'Sair'}
        </Button>
      </footer>

      <details>
        <summary>Visão recebida (JSON)</summary>
        <pre className={styles.json}>{JSON.stringify(view, null, 2)}</pre>
      </details>
    </main>
  );
}
