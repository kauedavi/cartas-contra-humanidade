import { useInviteLink } from './useInviteLink';
import styles from './RoomBanner.module.css';

interface RoomBannerProps {
  roomCode: string;
}

/** Letreiro neon do topo: o código da sala em destaque e o botão de copiar o convite. */
export function RoomBanner({ roomCode }: RoomBannerProps) {
  const invite = useInviteLink(roomCode);
  return (
    <section className={styles.banner} aria-labelledby="room-code-label">
      <span className={styles.rail} aria-hidden="true" />
      <div className={styles.sign}>
        <p id="room-code-label" className={styles.label}>
          Código da sala
        </p>
        <div className={styles.row}>
          <p className={styles.code}>{roomCode}</p>
          <button type="button" className={styles.copy} onClick={invite.copy}>
            <span aria-hidden="true">🔗</span> {invite.isCopied ? 'Link copiado!' : 'Copiar link'}
          </button>
        </div>
      </div>
      <span className={styles.rail} aria-hidden="true" />
    </section>
  );
}
