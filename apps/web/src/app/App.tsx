import { CardPreview } from '@/features/card-preview';
import styles from './App.module.css';

/** Raiz da aplicação. Nas próximas etapas, alterna entre as telas (menu, lobby, partida). */
export function App() {
  return (
    <main className={styles.app}>
      <header className={styles.header}>
        <h1 className={styles.title}>Cartas Contra a Humanidade</h1>
        <p className={styles.subtitle}>Etapa 0 — fundação do projeto</p>
      </header>
      <CardPreview />
    </main>
  );
}
