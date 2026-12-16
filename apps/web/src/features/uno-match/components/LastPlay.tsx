import type { UnoPublicPlayer } from '@cah/engine-uno';
import { nameOf } from '@/shared/match';
import { cardLabel, type TurnPhase } from '../unoMatchView';
import { SunCard } from './SunCard';
import styles from './LastPlay.module.css';

interface LastPlayProps {
  turn: TurnPhase;
  players: readonly UnoPublicPlayer[];
  /** `compact` no painel por cima da mesa 3D; `large` no centro da mesa 2D. */
  size: 'compact' | 'large';
}

/**
 * Mini visor da última jogada: a carta do topo (ou todas as cartas de uma jogada com Espelho
 * ou Sequência), quem jogou e o nome das cartas. No começo da mão, a carta virada do monte.
 */
export function LastPlay({ turn, players, size }: LastPlayProps) {
  const play = turn.lastPlay;
  const cards = play?.cards ?? [turn.topCard];
  const names = cards.map(cardLabel).join(' + ');
  const who = play ? `${nameOf(players, play.playedBy)} jogou` : 'Virada do monte';
  return (
    <figure className={`${styles.lastPlay} ${styles[size]}`}>
      <div className={styles.cards}>
        {cards.map((card) => (
          <div key={card.id} className={styles.card}>
            <SunCard card={card} size="fill" />
          </div>
        ))}
      </div>
      <figcaption className={styles.caption}>
        <span className={styles.who}>{who}</span>
        <span>{names}</span>
      </figcaption>
    </figure>
  );
}
