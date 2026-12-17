import type { UnoRevealedHand } from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { nameOf } from '@/shared/match';
import { effectLines } from '../packEffects';
import { cardLabel, type TurnPhase } from '../unoMatchView';
import { SunCard } from './SunCard';
import styles from './TableEffects.module.css';

interface TableEffectsProps {
  view: UnoView;
  turn: TurnPhase;
}

/**
 * Efeitos dos pacotes na mesa (seção 2.7): o que está "em órbita" (Congelar, Satélite, Cometa,
 * Constelação...), a mão que você espia com o Telescópio (só você vê) e as mãos abertas pela
 * Mão Aberta (todos veem). Some quando não há nada.
 */
export function TableEffects({ view, turn }: TableEffectsProps) {
  const lines = effectLines(view, turn);
  const { peek, revealedHands } = turn;
  if (lines.length === 0 && !peek && revealedHands.length === 0) return null;
  return (
    <section className={styles.effects} aria-label="Efeitos na mesa">
      {lines.length > 0 && (
        <ul className={styles.lines}>
          {lines.map((line) => (
            <li key={line.key} className={styles.line}>
              <span className={styles.icon} aria-hidden="true">
                {line.icon}
              </span>
              {line.text}
            </li>
          ))}
        </ul>
      )}
      {peek && (
        <RevealedHand
          hand={peek}
          title={`🔭 Telescópio: a mão de ${nameOf(view.players, peek.playerId)} (só você vê)`}
        />
      )}
      {revealedHands.map((hand) => (
        <RevealedHand
          key={hand.playerId}
          hand={hand}
          title={`👁 Mão Aberta: ${nameOf(view.players, hand.playerId)}`}
        />
      ))}
    </section>
  );
}

function RevealedHand({ hand, title }: { hand: UnoRevealedHand; title: string }) {
  return (
    <figure className={styles.hand}>
      <figcaption className={styles.title}>{title}</figcaption>
      <ul className={styles.cards} aria-label={hand.cards.map(cardLabel).join(', ')}>
        {hand.cards.map((card) => (
          <li key={card.id} className={styles.card}>
            <SunCard card={card} size="fill" />
          </li>
        ))}
      </ul>
    </figure>
  );
}
