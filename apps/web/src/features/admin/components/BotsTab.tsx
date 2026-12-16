import { useState } from 'react';
import type { GameView } from '@cah/protocol';
import {
  BOT_SPEED_LABELS,
  BOT_SPEED_OPTIONS,
  useAdminRoomState,
  type AdminRoom,
} from '@/shared/admin';
import { REJECTION_TEXT } from '@/shared/text/messages';
import { Button } from '@/shared/ui';
import { BotHand } from './BotHand';
import styles from './BotsTab.module.css';

interface BotsTabProps {
  room: AdminRoom;
  view: GameView;
}

/**
 * Aba "Bots": velocidade de todos, entrar e sair, e a mão de cada um (para conferir se uma
 * carta dada chegou, ou ver o que o bot tem antes de testar uma regra).
 */
export function BotsTab({ room, view }: BotsTabProps) {
  const { bots, speed } = useAdminRoomState(room);
  const [openHandId, setOpenHandId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function addBot(): void {
    const rejection = room.addBot();
    setError(rejection ? REJECTION_TEXT[rejection] : null);
  }

  return (
    <div className={styles.tab}>
      <section aria-labelledby="admin-bot-speed">
        <h3 id="admin-bot-speed" className={styles.heading}>
          Velocidade
        </h3>
        <div className={styles.speeds} role="group" aria-labelledby="admin-bot-speed">
          {BOT_SPEED_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              className={styles.speed}
              aria-pressed={speed === option}
              onClick={() => room.setSpeed(option)}
            >
              {BOT_SPEED_LABELS[option]}
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="admin-bot-list">
        <h3 id="admin-bot-list" className={styles.heading}>
          Na mesa ({bots.length})
        </h3>
        <ul className={styles.bots}>
          {bots.map((bot) => {
            const player = view.players.find((p) => p.id === bot.id);
            const isHandOpen = openHandId === bot.id;
            return (
              <li key={bot.id} className={styles.bot}>
                <div className={styles.botRow}>
                  <span className={styles.name}>{bot.name}</span>
                  <span className={styles.meta}>
                    {player ? `${player.handSize} carta(s) · ${player.score} pts` : 'entrando…'}
                  </span>
                  <button
                    type="button"
                    className={styles.small}
                    aria-expanded={isHandOpen}
                    onClick={() => setOpenHandId(isHandOpen ? null : bot.id)}
                  >
                    {isHandOpen ? 'Esconder mão' : 'Ver mão'}
                  </button>
                  <button
                    type="button"
                    className={styles.small}
                    aria-label={`Tirar ${bot.name} da sala`}
                    onClick={() => room.removeBot(bot.id)}
                  >
                    Tirar
                  </button>
                </div>
                {isHandOpen && <BotHand view={room.botView(bot.id)} />}
              </li>
            );
          })}
        </ul>
        <Button variant="secondary" className={styles.add} onClick={addBot}>
          ➕ Adicionar bot
        </Button>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
