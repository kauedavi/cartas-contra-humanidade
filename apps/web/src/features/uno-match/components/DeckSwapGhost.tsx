import type { CSSProperties } from 'react';
import { GHOST_GRIN_TOP, ghostPortraitUrls } from '@/scene/lite';
import styles from './DeckSwapGhost.module.css';

interface DeckSwapGhostProps {
  /** Chamado quando a aparição termina (o fantasma já sumiu). */
  onEnd: () => void;
}

/** A risada escrita em cima do fantasma; cada letra pula no próprio ritmo (só no CSS). */
const LAUGH_LETTERS = [...'HAHAHAH'];

/** Variável CSS com a altura de onde o sorriso abre (valor calculado, por isso no `style`). */
type GrinStyle = CSSProperties & { '--grin-top': string };

/**
 * Aparição rápida do fantasma quando o jogador tira a Troca de Deck do monte: ele surge, abre
 * o sorriso, ri ("HAHAHAH" escrito em cima dele) e se desfaz em uns 2 s. Só aparece na tela de quem tirou a carta. Não bloqueia
 * cliques e fica acima da mão, para não cobrir as cartas.
 */
export function DeckSwapGhost({ onEnd }: DeckSwapGhostProps) {
  const { body, grin } = ghostPortraitUrls();
  const style: GrinStyle = { '--grin-top': `${GHOST_GRIN_TOP * 100}%` };
  return (
    <div className={styles.overlay}>
      <p className={styles.announce} role="status">
        Um fantasma riu para você: você tirou a Troca de Deck!
      </p>
      <div
        className={styles.ghost}
        style={style}
        aria-hidden="true"
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) onEnd();
        }}
      >
        <span className={styles.aura} />
        <img className={styles.layer} src={body} alt="" draggable={false} />
        <img className={styles.grin} src={grin} alt="" draggable={false} />
        <span className={styles.laugh}>
          {LAUGH_LETTERS.map((letter, position) => (
            // A palavra é fixa: as letras nunca mudam de ordem.
            <span key={position} className={styles.letter}>
              {letter}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}
