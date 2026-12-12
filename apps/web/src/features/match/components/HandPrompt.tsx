import { Button } from '@/shared/ui';
import { playButtonLabel } from '../matchView';
import styles from './HandPrompt.module.css';

interface HandPromptProps {
  /** Quantas cartas a carta preta pede. */
  pick: number;
  /** Quantas ainda faltam escolher. */
  missing: number;
  onPlay: () => void;
}

/** Instrução e botão de jogar logo acima da mão em leque, onde o olho está na hora de escolher. */
export function HandPrompt({ pick, missing, onPlay }: HandPromptProps) {
  return (
    <div className={styles.prompt}>
      <p className={styles.text} role="status">
        {pick === 1 ? 'Escolha a mais engraçada' : `Escolha ${pick} cartas, na ordem de leitura`}
      </p>
      <Button disabled={missing !== 0} onClick={onPlay}>
        {playButtonLabel(missing)}
      </Button>
    </div>
  );
}
