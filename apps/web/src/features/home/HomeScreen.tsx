import { useState, type FormEvent } from 'react';
import { MAX_NAME_LENGTH } from '@cah/engine';
import { ROOM_CODE_LENGTH, isValidRoomCode, normalizeRoomCode } from '@cah/net';
import {
  hostRoom,
  joinRoom,
  lastUsedName,
  roomCodeFromUrl,
  useSessionControl,
} from '@/shared/session';
import { Button } from '@/shared/ui';
import styles from './HomeScreen.module.css';

/** Tela inicial: escolher o nome e criar uma sala ou entrar em uma. */
export function HomeScreen() {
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
        'Não foi possível criar a sala. Verifique a conexão com a internet e tente de novo.',
      );
    } finally {
      setCreating(false);
    }
  }

  function handleJoin(event: FormEvent) {
    event.preventDefault();
    if (!nameIsValid) return setError('Digite seu nome antes de entrar.');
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
    </main>
  );
}
