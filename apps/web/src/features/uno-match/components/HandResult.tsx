import type { CSSProperties } from 'react';
import { COMET_BONUS, cardPoints } from '@cah/engine-uno';
import type { UnoView } from '@cah/protocol';
import { nameOf } from '@/shared/match';
import { Button } from '@/shared/ui';
import { cardLabel, type HandResultPhase } from '../unoMatchView';
import { SunCard } from './SunCard';
import styles from './HandResult.module.css';

/** Ordem de aparição da carta na contagem (valor dinâmico, por isso fica no `style`). */
type RevealStyle = CSSProperties & { '--reveal-order': number };

interface HandResultProps {
  view: UnoView;
  result: HandResultPhase;
  /** Só o anfitrião, no fim da partida: volta todos ao lobby. */
  onBackToLobby?: () => void;
}

/**
 * Fim da mão ou da partida: quem zerou, os pontos (com o bônus do Cometa, seção 2.7.4) e as
 * cartas que sobraram com cada um.
 */
export function HandResult({ view, result, onBackToLobby }: HandResultProps) {
  const winner = result.winnerId === view.playerId ? 'Você' : nameOf(view.players, result.winnerId);
  const isGameOver = result.kind === 'gameOver';
  let revealOrder = 0;

  return (
    <section className={styles.result} aria-labelledby="hand-result-title">
      <h2 id="hand-result-title" className={styles.title}>
        {isGameOver ? `🏆 ${winner} venceu a partida!` : `☀ ${winner} zerou a mão!`}
      </h2>
      {view.settings.scoring === 'points' && (
        <p className={styles.points}>
          +{result.points} pontos para {winner === 'Você' ? 'você' : winner}
        </p>
      )}
      {result.cometHolderId && (
        <p className={styles.comet}>
          ☄ {nameOf(view.players, result.cometHolderId)} ficou com o Cometa: +{COMET_BONUS} pontos
          extras para quem venceu
        </p>
      )}

      <ul className={styles.hands}>
        {result.hands.map((hand) => (
          <li key={hand.playerId} className={styles.row}>
            <span className={styles.name}>
              {nameOf(view.players, hand.playerId)}
              <small> · {hand.cards.reduce((sum, card) => sum + cardPoints(card), 0)} pts</small>
            </span>
            <ul className={styles.cards} aria-label="Cartas que sobraram">
              {hand.cards.map((card) => {
                // Contagem carta a carta (RUV-8): cada carta aparece um pouco depois da anterior.
                const style: RevealStyle = { '--reveal-order': revealOrder++ };
                return (
                  <li key={card.id} className={styles.card} style={style} title={cardLabel(card)}>
                    <SunCard card={card} size="small" />
                    <span className={styles.cardPoints}>+{cardPoints(card)}</span>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>

      {isGameOver ? (
        onBackToLobby ? (
          <Button onClick={onBackToLobby}>Voltar ao lobby</Button>
        ) : (
          <p className={styles.next}>Aguardando o anfitrião…</p>
        )
      ) : (
        <p className={styles.next}>A próxima mão começa em instantes…</p>
      )}
    </section>
  );
}
