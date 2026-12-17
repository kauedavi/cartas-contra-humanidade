import type { UnoView } from '@cah/protocol';
import { nameOf } from '@/shared/match';
import { missText, noteText } from '../packEffects';
import { cardLabel, type TurnPhase } from '../unoMatchView';
import { SunCard } from './SunCard';
import styles from './LastPlay.module.css';

interface LastPlayProps {
  view: UnoView;
  turn: TurnPhase;
  /** `compact` no painel por cima da mesa 3D; `large` no centro da mesa 2D. */
  size: 'compact' | 'large';
}

/**
 * Mini visor da última jogada: a carta do topo (ou todas as cartas de uma jogada com Espelho,
 * Sequência ou Erupção Solar), quem jogou, o alvo e o nome das cartas. Embaixo, o que a jogada
 * causou (cartas de pacote) e a tentativa errada no Apagão Solar. No começo da mão, a carta
 * virada do monte.
 */
export function LastPlay({ view, turn, size }: LastPlayProps) {
  const play = turn.lastPlay;
  const cards = play?.cards ?? [turn.topCard];
  const names = cards.map(cardLabel).join(' + ');
  const target = play?.targetId ? ` → ${nameOf(view.players, play.targetId)}` : '';
  const who = play ? `${nameOf(view.players, play.playedBy)} jogou${target}` : 'Virada do monte';
  const notes = play?.notes?.map((note) => noteText(view, note, play.playedBy)) ?? [];
  const miss = missText(view, turn);
  return (
    <figure className={`${styles.lastPlay} ${styles[size]}`}>
      <div className={styles.cards}>
        {cards.map((card) => (
          <div key={card.id} className={styles.card}>
            <SunCard card={card} size="fill" />
          </div>
        ))}
      </div>
      <figcaption className={styles.caption} aria-live="polite">
        <span className={styles.who}>{who}</span>
        <span>{names}</span>
        {notes.map((note, index) => (
          // As notas de uma jogada não mudam de ordem: a posição serve de chave.
          <span key={index} className={styles.note}>
            {note}
          </span>
        ))}
        {miss && <span className={styles.miss}>{miss}</span>}
      </figcaption>
    </figure>
  );
}
