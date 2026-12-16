import { useState } from 'react';
import {
  isCahError,
  isUnoError,
  type GameKind,
  type HostCommand,
  type HostSession,
  type IntentError,
} from '@cah/protocol';
import { GAME_ERROR_TEXT, UNO_ERROR_TEXT } from '@/shared/text/messages';

/** Resposta da última ação do admin, mostrada no rodapé do painel. */
export interface AdminFeedback {
  readonly tone: 'ok' | 'error';
  readonly text: string;
}

/**
 * Explica a recusa de um comando, no texto do jogo da sala: os dois motores têm motivos com o
 * mesmo nome (ex.: `card-unavailable`) e explicações diferentes.
 */
export function adminErrorText(error: IntentError, game: GameKind): string {
  if (game === 'uno' && isUnoError(error)) return UNO_ERROR_TEXT[error];
  if (game === 'cah' && isCahError(error)) return GAME_ERROR_TEXT[error];
  return 'Isso não vale no jogo que a sala está rodando.';
}

/**
 * Envia um comando do admin ao anfitrião e guarda o resultado para mostrar. O anfitrião roda
 * neste navegador, então a resposta (aceito ou o motivo da recusa) já vem na hora.
 */
export function useAdminCommand(session: HostSession) {
  const [feedback, setFeedback] = useState<AdminFeedback | null>(null);

  function run(command: HostCommand, successText: string): void {
    session.command(command);
    const { lastError, view } = session.getSnapshot();
    if (!lastError) return setFeedback({ tone: 'ok', text: successText });
    setFeedback({ tone: 'error', text: adminErrorText(lastError, view?.game ?? 'cah') });
  }

  return { feedback, setFeedback, run };
}
