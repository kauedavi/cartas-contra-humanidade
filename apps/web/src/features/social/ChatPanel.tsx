import type { PlayerId } from '@cah/engine';
import { MAX_CHAT_LENGTH, type ChatMessage, type SocialSendResult } from '@cah/protocol';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { SEND_PROBLEM_TEXT } from './socialText';
import styles from './ChatPanel.module.css';

interface ChatPanelProps {
  messages: readonly ChatMessage[];
  playerId: PlayerId;
  /** Cor do boneco de cada jogador (bolinha ao lado do nome), ou `null` se ele saiu. */
  colorOf: (playerId: PlayerId) => string | null;
  onSend: (text: string) => SocialSendResult;
  onClose: () => void;
}

/** Chat lateral (RE-05): mensagens da sala e o campo para escrever. Esc fecha. */
export function ChatPanel({ messages, playerId, colorOf, onSend, onClose }: ChatPanelProps) {
  const [draft, setDraft] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const list = useRef<HTMLOListElement>(null);

  // Mantém a conversa rolada até a mensagem mais nova.
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [messages]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = onSend(draft);
    if (result === 'sent') {
      setDraft('');
      setProblem(null);
    } else {
      setProblem(SEND_PROBLEM_TEXT[result]);
    }
  }

  return (
    <section className={styles.panel} aria-label="Chat">
      <ol ref={list} className={styles.messages} aria-live="polite">
        {messages.length === 0 && <li className={styles.empty}>Ninguém falou nada ainda.</li>}
        {messages.map((message) => {
          const color = colorOf(message.playerId);
          return (
            <li key={message.id} className={styles.message}>
              <span
                className={styles.dot}
                style={color ? { background: color } : undefined}
                aria-hidden="true"
              />
              <strong className={styles.author}>
                {message.playerId === playerId ? 'Você' : message.name}
              </strong>{' '}
              <span className={styles.text}>{message.text}</span>
            </li>
          );
        })}
      </ol>
      <form className={styles.form} onSubmit={submit}>
        <input
          className={styles.input}
          value={draft}
          maxLength={MAX_CHAT_LENGTH}
          placeholder="Escreva e aperte Enter"
          aria-label="Mensagem para a sala"
          autoComplete="off"
          // Abrir o chat já é pedir para digitar.
          autoFocus
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => event.key === 'Escape' && onClose()}
        />
        <button type="submit" className={styles.send} aria-label="Enviar mensagem">
          ➤
        </button>
      </form>
      {problem && (
        <p className={styles.problem} role="status">
          {problem}
        </p>
      )}
    </section>
  );
}
