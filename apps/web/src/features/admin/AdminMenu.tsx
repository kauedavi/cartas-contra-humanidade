import styles from './AdminMenu.module.css';

interface AdminMenuProps {
  /** Id do painel que o botão abre (para leitores de tela). */
  panelId: string;
  isOpen: boolean;
  onToggle: () => void;
}

/** Botão "Admin" da barra do topo (só na sala de testes `ADM23`): abre e fecha o painel. */
export function AdminMenu({ panelId, isOpen, onToggle }: AdminMenuProps) {
  return (
    <button
      type="button"
      className={styles.trigger}
      aria-expanded={isOpen}
      aria-controls={panelId}
      onClick={onToggle}
    >
      🛠 Admin
    </button>
  );
}
