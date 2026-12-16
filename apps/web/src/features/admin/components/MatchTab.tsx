import type { GameView, HostCommand } from '@cah/protocol';
import { Button } from '@/shared/ui';
import type { AdminFeedback } from '../useAdminCommand';
import styles from './MatchTab.module.css';

interface MatchTabProps {
  view: GameView;
  run: (command: HostCommand, successText: string) => void;
  onFeedback: (feedback: AdminFeedback) => void;
}

const GAME_NAMES = { cah: 'Cartas Contra a Humanidade', uno: 'SUN' } as const;

/**
 * Aba "Partida": em que pé está a partida, atalho para voltar ao lobby e a visão completa do
 * anfitrião em JSON (para copiar e colar num relato de bug).
 */
export function MatchTab({ view, run, onFeedback }: MatchTabProps) {
  const json = JSON.stringify(view, null, 2);
  const isInLobby = view.phase.kind === 'lobby';

  async function copyView(): Promise<void> {
    try {
      await navigator.clipboard.writeText(json);
      onFeedback({ tone: 'ok', text: '✔ Visão copiada para a área de transferência.' });
    } catch {
      onFeedback({ tone: 'error', text: 'O navegador não deixou copiar: copie do quadro abaixo.' });
    }
  }

  return (
    <div className={styles.tab}>
      <dl className={styles.facts}>
        <dt>Jogo</dt>
        <dd>{GAME_NAMES[view.game]}</dd>
        <dt>Fase</dt>
        <dd>
          <code>{view.phase.kind}</code>
        </dd>
        <dt>Jogadores</dt>
        <dd>{view.players.length}</dd>
      </dl>

      <div className={styles.actions}>
        <Button
          variant="secondary"
          disabled={isInLobby}
          onClick={() => run({ type: 'resetToLobby' }, '✔ De volta ao lobby.')}
        >
          ↩ Voltar ao lobby
        </Button>
        <Button variant="secondary" onClick={() => void copyView()}>
          📋 Copiar visão (JSON)
        </Button>
      </div>

      <details className={styles.details}>
        <summary>Visão do anfitrião (JSON)</summary>
        <pre className={styles.json}>{json}</pre>
      </details>
    </div>
  );
}
