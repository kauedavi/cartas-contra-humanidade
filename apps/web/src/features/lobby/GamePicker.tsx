import type { GameKind } from '@cah/protocol';
import styles from './GamePicker.module.css';

interface GameChoice {
  readonly id: string;
  readonly name: string;
  /** Linha amarela abaixo do nome (opcional). */
  readonly tagline?: string;
  readonly description: string;
  /** Jogo que a sala roda ao escolher esta opção; `null` = ainda não pode ser jogado. */
  readonly game: GameKind;
  readonly art: 'cah' | 'sun';
}

/** Jogos que a sala pode rodar. */
const GAME_CHOICES: readonly GameChoice[] = [
  {
    id: 'cah',
    name: 'Cartas Contra a Humanidade',
    description: 'Respostas absurdas para perguntas insanas',
    game: 'cah',
    art: 'cah',
  },
  {
    id: 'sun',
    name: 'SUN',
    tagline: 'Jogo de cartas',
    description: 'Combine cor, número ou símbolo e zere a mão primeiro',
    game: 'uno',
    art: 'sun',
  },
];

interface GamePickerProps {
  /** Jogo que a sala está rodando agora. */
  activeGame: GameKind;
  /** Só o anfitrião recebe: troca o jogo da sala (os jogadores continuam). */
  onSelect?: (game: GameKind) => void;
}

/** Cartões dos jogos da sala: o ativo fica aceso; o anfitrião clica em outro para trocar. */
export function GamePicker({ activeGame, onSelect }: GamePickerProps) {
  return (
    <ul className={styles.choices}>
      {GAME_CHOICES.map((choice) => {
        const isActive = choice.game === activeGame;
        const canSelect = onSelect !== undefined;
        return (
          <li key={choice.id}>
            <button
              type="button"
              className={`${styles.choice} ${styles[choice.art]}`}
              aria-pressed={isActive}
              disabled={!canSelect || isActive}
              title={canSelect ? undefined : 'Só o anfitrião pode trocar o jogo.'}
              onClick={() => onSelect?.(choice.game)}
            >
              <GameArt art={choice.art} />
              <span className={styles.name}>{choice.name}</span>
              {choice.tagline && <span className={styles.tagline}>{choice.tagline}</span>}
              <span className={styles.status}>{statusText(isActive, canSelect)}</span>
              <span className={styles.description}>{choice.description}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function statusText(isActive: boolean, canSelect: boolean): string {
  if (isActive) return 'Jogo ativo';
  return canSelect ? 'Clique para jogar' : 'Escolha do anfitrião';
}

/** Desenho do cartão, só com CSS (as cartas em leque de cada jogo). */
function GameArt({ art }: { art: GameChoice['art'] }) {
  if (art === 'cah') {
    return (
      <span className={styles.art} aria-hidden="true">
        <span className={`${styles.mini} ${styles.miniBlack}`}>Cartas Contra a Humanidade</span>
        <span className={`${styles.mini} ${styles.miniWhite}`}>Cartas Contra a Humanidade</span>
      </span>
    );
  }
  return (
    <span className={`${styles.art} ${styles.sunArt}`} aria-hidden="true">
      <span className={`${styles.mini} ${styles.miniCyan}`}>☀</span>
      <span className={`${styles.mini} ${styles.miniPink}`}>☀</span>
      <span className={`${styles.mini} ${styles.miniYellow}`}>☀</span>
    </span>
  );
}
