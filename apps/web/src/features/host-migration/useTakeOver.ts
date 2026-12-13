import { useEffect, useRef, useState } from 'react';
import type { GameSession } from '@cah/protocol';
import { takeOverRoom, useSessionControl } from '@/shared/session';

/**
 * - `idle`: ninguém pediu para assumir;
 * - `claiming`: tentando registrar o código da sala (pode demorar se o anfitrião caiu sem fechar a aba);
 * - `failed`: o tempo acabou sem conseguir (dá para tentar de novo).
 */
export type TakeOverStatus = 'idle' | 'claiming' | 'failed';

/**
 * Botão "Assumir controle" (RF-07). Se outro jogador assumir antes (ou o anfitrião voltar),
 * esta sessão reconecta sozinha, o aviso some e a tentativa é cancelada.
 */
export function useTakeOver(session: GameSession) {
  const { start } = useSessionControl();
  const [status, setStatus] = useState<TakeOverStatus>('idle');
  const attempt = useRef<AbortController | null>(null);

  useEffect(() => () => attempt.current?.abort(), []);

  async function takeOver() {
    if (attempt.current) return;
    const controller = new AbortController();
    attempt.current = controller;
    setStatus('claiming');

    const result = await takeOverRoom(session, controller.signal);
    attempt.current = null;
    if (controller.signal.aborted) {
      // Cancelado no último instante (o jogador saiu): libera o código da sala.
      if (result.ok) result.session.leave();
      return;
    }
    if (!result.ok) {
      setStatus('failed');
      return;
    }
    // Troca primeiro e encerra a sessão antiga em seguida: a tela não passa pelo "Você saiu".
    start(result.session);
    session.leave();
  }

  return { status, takeOver: () => void takeOver() };
}
