import { useState } from 'react';
import { createPortal } from 'react-dom';
import type { AdminRoom } from '@/shared/admin';
import { useSnapshot } from '@/shared/session';
import { useWindowKeys } from '@/shared/ui';
import { BotsTab } from './components/BotsTab';
import { CardsTab } from './components/CardsTab';
import { MatchTab } from './components/MatchTab';
import { useAdminCommand } from './useAdminCommand';
import styles from './AdminPanel.module.css';

const TABS = [
  { id: 'cards', label: '🃏 Cartas' },
  { id: 'bots', label: '🤖 Bots' },
  { id: 'match', label: '🎲 Partida' },
] as const;
type TabId = (typeof TABS)[number]['id'];

interface AdminPanelProps {
  id: string;
  room: AdminRoom;
  /** Fechado, o painel só fica escondido: a aba e a busca continuam onde estavam. */
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Painel lateral do admin, em abas: cartas (dar qualquer carta para alguém), bots (entrar,
 * sair, velocidade, ver a mão) e partida (estado e atalhos). Fecha com Esc ou no ✕.
 * Fica por cima da tela inteira (num portal), do lado direito, sem cobrir a mesa toda.
 */
export function AdminPanel({ id, room, isOpen, onClose }: AdminPanelProps) {
  const { view } = useSnapshot(room.session);
  const [tab, setTab] = useState<TabId>('cards');
  const { feedback, setFeedback, run } = useAdminCommand(room.session);

  useWindowKeys(
    {
      onKeyDown: (event) => {
        if (event.key === 'Escape') onClose();
      },
    },
    isOpen,
  );

  return createPortal(
    <aside id={id} className={styles.panel} hidden={!isOpen} aria-labelledby={`${id}-title`}>
      <header className={styles.header}>
        <h2 id={`${id}-title`} className={styles.title}>
          🛠 Admin
        </h2>
        <button
          type="button"
          className={styles.close}
          aria-label="Fechar o menu de admin"
          onClick={onClose}
        >
          ✕
        </button>
      </header>

      <div role="tablist" aria-label="Seções do admin" className={styles.tabs}>
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`${id}-tab-${item.id}`}
            aria-selected={tab === item.id}
            aria-controls={`${id}-section`}
            className={styles.tab}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`${id}-section`}
        aria-labelledby={`${id}-tab-${tab}`}
        className={styles.body}
      >
        {view && tab === 'cards' && <CardsTab view={view} run={run} />}
        {view && tab === 'bots' && <BotsTab room={room} view={view} />}
        {view && tab === 'match' && <MatchTab view={view} run={run} onFeedback={setFeedback} />}
      </div>

      <p
        role="status"
        className={feedback?.tone === 'error' ? styles.feedbackError : styles.feedback}
      >
        {feedback?.text ?? 'Sala de testes: só existe neste navegador.'}
      </p>
    </aside>,
    document.body,
  );
}
