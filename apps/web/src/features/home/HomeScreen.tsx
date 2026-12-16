import { useState, type FormEvent } from 'react';
import type { Skin } from '@cah/customization';
import { MAX_NAME_LENGTH } from '@cah/engine';
import { ROOM_CODE_LENGTH, isValidRoomCode, normalizeRoomCode } from '@cah/net';
import { isAdminRoomCode } from '@/shared/admin';
import {
  hostRoom,
  joinRoom,
  lastUsedName,
  openAdminRoom,
  roomCodeFromUrl,
  useSessionControl,
} from '@/shared/session';
import { Button } from '@/shared/ui';
import { HomeAvatar } from './HomeAvatar';
import styles from './HomeScreen.module.css';

interface HomeScreenProps {
  /** Skin salva neste navegador (aparece no boneco grande). */
  skin: Skin;
  /** Abre o editor do boneco. */
  onEditSkin: () => void;
  /** Abre os créditos (cartas, licença e bibliotecas). */
  onShowCredits: () => void;
}

/**
 * Tela inicial: à esquerda, o seu boneco e o botão para personalizar; à direita, o nome
 * e as opções de criar uma sala ou entrar em uma.
 */
export function HomeScreen({ skin, onEditSkin, onShowCredits }: HomeScreenProps) {
  const { start } = useSessionControl();
  const [name, setName] = useState(lastUsedName);
  const [code, setCode] = useState(roomCodeFromUrl);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const trimmedName = name.trim();
  const nameIsValid = trimmedName.length > 0 && trimmedName.length <= MAX_NAME_LENGTH;
  const normalizedCode = normalizeRoomCode(code);

  async function handleCreate() {
    if (!nameIsValid) return setError('Digite seu nome antes de criar a sala.');
    setError(null);
    setCreating(true);
    try {
      start(await hostRoom(trimmedName));
    } catch (cause) {
      console.error('Falha ao criar a sala:', cause);
      setError(
        'Não foi possível criar a sala. Confira a internet (redes de escola ou empresa às vezes bloqueiam) e tente de novo.',
      );
    } finally {
      setCreating(false);
    }
  }

  function handleJoin(event: FormEvent) {
    event.preventDefault();
    if (!nameIsValid) return setError('Digite seu nome antes de entrar.');
    if (isAdminRoomCode(code)) {
      setError(null);
      const room = openAdminRoom(trimmedName);
      return start(room.session, room);
    }
    if (!isValidRoomCode(normalizedCode)) {
      return setError(`O código da sala tem ${ROOM_CODE_LENGTH} letras/números.`);
    }
    setError(null);
    start(joinRoom(normalizedCode, trimmedName));
  }

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <h1 className={styles.title}>Cartas Contra a Humanidade</h1>
        <p className={styles.subtitle}>Um jogo para pessoas horríveis (e seus amigos).</p>
      </header>

      <div className={styles.content}>
        <section className={styles.character} aria-label="Seu boneco">
          <HomeAvatar skin={skin} name={trimmedName} />
          <Button variant="secondary" className={styles.customize} onClick={onEditSkin}>
            🎨 Personalizar
          </Button>
        </section>

        <section className={styles.panel}>
          <label className={styles.field}>
            <span>Seu nome</span>
            <input
              className={styles.input}
              value={name}
              maxLength={MAX_NAME_LENGTH}
              autoComplete="nickname"
              placeholder="Como os amigos te chamam"
              onChange={(event) => setName(event.target.value)}
            />
          </label>

          <div className={styles.actions}>
            <Button onClick={handleCreate} disabled={creating}>
              {creating ? 'Criando sala…' : 'Criar sala'}
            </Button>

            <span className={styles.or}>ou</span>

            <form className={styles.join} onSubmit={handleJoin}>
              <input
                className={`${styles.input} ${styles.code}`}
                value={code}
                maxLength={ROOM_CODE_LENGTH + 2}
                placeholder="CÓDIGO"
                aria-label="Código da sala"
                onChange={(event) => setCode(event.target.value)}
              />
              <Button type="submit" variant="secondary">
                Entrar
              </Button>
            </form>
          </div>

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
        </section>
      </div>

      <footer className={styles.footer}>
        <span>Projeto de fãs, gratuito e sem fins comerciais.</span>
        <button type="button" className={styles.footerLink} onClick={onShowCredits}>
          Créditos e licença
        </button>
      </footer>
    </main>
  );
}
