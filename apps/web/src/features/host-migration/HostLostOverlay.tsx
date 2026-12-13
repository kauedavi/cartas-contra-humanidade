import type { GameSession } from '@cah/protocol';
import { useSessionControl } from '@/shared/session';
import { Button } from '@/shared/ui';
import { useAfterDelay } from './useAfterDelay';
import { useTakeOver } from './useTakeOver';
import styles from './HostLostOverlay.module.css';

/** Espera antes de oferecer o botão: uma queda rápida de Wi-Fi volta sozinha. */
const OFFER_DELAY_MS = 3_000;

/**
 * Conexão com o anfitrião perdida (RF-07): a partida fica pausada e, se ele não voltar,
 * qualquer jogador pode assumir o controle da sala. Quem não quiser esperar pode sair.
 */
export function HostLostOverlay({ session }: { session: GameSession }) {
  const { end } = useSessionControl();
  const { status, takeOver } = useTakeOver(session);
  const canOffer = useAfterDelay(OFFER_DELAY_MS);

  return (
    <div className={styles.backdrop}>
      <section className={styles.panel} role="alertdialog" aria-labelledby="host-lost-title">
        <h2 id="host-lost-title">📡 Conexão com o anfitrião perdida</h2>
        <p>A partida está pausada. Tentando reconectar…</p>
        {canOffer && (
          <>
            <p className={styles.hint}>
              Se o anfitrião saiu, alguém pode assumir: quem clicar primeiro vira o novo anfitrião.
              Mãos e pontos continuam; a rodada atual recomeça.
            </p>
            <Button onClick={takeOver} disabled={status === 'claiming'}>
              {status === 'claiming' ? 'Assumindo a sala…' : 'Assumir controle'}
            </Button>
            {status === 'claiming' && (
              <p className={styles.hint} role="status">
                Se o anfitrião caiu sem fechar o jogo, isso pode levar até um minuto.
              </p>
            )}
            {status === 'failed' && (
              <p className={styles.error} role="alert">
                Não deu para assumir a sala. Tente de novo.
              </p>
            )}
            <Button variant="secondary" onClick={end}>
              Sair da sala
            </Button>
          </>
        )}
      </section>
    </div>
  );
}
