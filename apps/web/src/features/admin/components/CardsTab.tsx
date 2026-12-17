import { useState } from 'react';
import type { GameView, HostCommand } from '@cah/protocol';
import { canGrantCards, grantRecipients } from '../cardCatalog';
import { CahCardList } from './CahCardList';
import { SunCardGrid } from './SunCardGrid';
import styles from './CardsTab.module.css';

interface CardsTabProps {
  view: GameView;
  run: (command: HostCommand, successText: string) => void;
}

/**
 * Aba "Cartas": todas as cartas do jogo da sala. Clicar numa carta a coloca na mão de quem
 * estiver escolhido em "Dar para", como uma compra (a carta voa do monte e o som toca).
 */
export function CardsTab({ view, run }: CardsTabProps) {
  const recipients = grantRecipients(view);
  const [chosenId, setChosenId] = useState(view.playerId);
  const recipient =
    recipients.find((p) => p.id === chosenId) ??
    recipients.find((p) => p.id === view.playerId) ??
    recipients[0];
  const isEnabled = canGrantCards(view) && recipient !== undefined;

  function grant(cardId: string, label: string): void {
    if (!recipient) return;
    run({ type: 'grantCard', playerId: recipient.id, cardId }, `✔ ${label} → ${recipient.name}`);
  }

  return (
    <div className={styles.tab}>
      <label className={styles.recipient}>
        <span>Dar para</span>
        <select
          className={styles.select}
          value={recipient?.id ?? ''}
          onChange={(event) => setChosenId(event.target.value)}
        >
          {recipients.map((player) => (
            <option key={player.id} value={player.id}>
              {player.id === view.playerId ? `${player.name} (você)` : player.name}
            </option>
          ))}
        </select>
      </label>

      {!canGrantCards(view) && (
        <p className={styles.hint}>
          {view.game === 'cah'
            ? 'Comece a partida para dar cartas (no lobby ninguém tem mão ainda).'
            : 'Dá para dar cartas durante uma mão do SUN.'}
        </p>
      )}

      {view.game === 'cah' ? (
        <CahCardList
          isEnabled={isEnabled}
          onGrant={grant}
          onStackBlack={(cardId) =>
            run({ type: 'stackBlackCard', cardId }, '✔ Essa carta preta é a próxima pergunta')
          }
        />
      ) : (
        <SunCardGrid packs={view.settings.packs} isEnabled={isEnabled} onGrant={grant} />
      )}
    </div>
  );
}
