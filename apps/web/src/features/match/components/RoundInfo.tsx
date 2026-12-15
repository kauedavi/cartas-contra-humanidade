import type { PlayerView } from '@cah/engine';
import { czarIdOf, nameOf, roundNumberOf } from '../matchView';
import styles from './RoundInfo.module.css';

/** Informações do CAH na barra do topo: rodada, estilo de regra, Czar e meta de pontos. */
export function RoundInfo({ view }: { view: PlayerView }) {
  const round = roundNumberOf(view.phase);
  const czarId = czarIdOf(view.phase);

  return (
    <>
      {round !== null && <span className={styles.round}>Rodada {round}</span>}
      {round !== null && view.settings.ruleStyle === 'godIsDead' && (
        <span title="Sem Czar: todos votam na melhor resposta">💀 Deus Está Morto</span>
      )}
      {czarId && (
        <span>
          👑 Czar:{' '}
          <strong>{czarId === view.playerId ? 'você' : nameOf(view.players, czarId)}</strong>
        </span>
      )}
      <span className={styles.goal}>Meta: {view.settings.pointsToWin} pontos</span>
    </>
  );
}
