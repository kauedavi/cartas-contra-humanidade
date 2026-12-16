import { shuffle, type RandomSource } from '@cah/game-kit';
import type { CahIntent, CahView } from '@cah/protocol';
import { pickOne } from './chance';

/**
 * A próxima jogada de um bot no Cartas Contra a Humanidade: tudo aleatório (é um jogo de humor,
 * não há jogada "melhor"). Joga as cartas pedidas, revela e escolhe quando é o Czar e vota no
 * estilo "Deus Está Morto". `null` = nada a fazer agora.
 */
export function chooseCahMove(view: CahView, random: RandomSource): CahIntent | null {
  const { phase } = view;
  switch (phase.kind) {
    case 'playing': {
      const mustPlay =
        phase.participants.includes(view.playerId) &&
        phase.czarId !== view.playerId &&
        phase.yourSubmission === null;
      if (!mustPlay || view.hand.length < phase.blackCard.pick) return null;
      const cards = shuffle(view.hand, random).slice(0, phase.blackCard.pick);
      return { game: 'cah', type: 'playCards', cardIds: cards.map((c) => c.id) };
    }
    case 'judging':
      return phase.czarId === null ? voteMove(phase, random) : czarMove(view, phase, random);
    case 'lobby':
    case 'waitingForPlayers':
    case 'roundOver':
    case 'gameOver':
      return null;
  }
}

type JudgingPhase = Extract<CahView['phase'], { kind: 'judging' }>;

/** O Czar revela as respostas uma a uma e escolhe uma qualquer. */
function czarMove(view: CahView, phase: JudgingPhase, random: RandomSource): CahIntent | null {
  if (phase.czarId !== view.playerId) return null;
  if (phase.revealedCount < phase.answers.length) return { game: 'cah', type: 'revealNext' };
  const index = Math.floor(random() * phase.answers.length);
  return { game: 'cah', type: 'chooseWinner', answerIndex: index };
}

/** "Deus Está Morto": vota numa resposta já revelada que não seja a própria. */
function voteMove(phase: JudgingPhase, random: RandomSource): CahIntent | null {
  if (!phase.canVote || phase.yourVote !== null) return null;
  const choices = phase.answers.flatMap((answer, index) =>
    answer !== null && index !== phase.yourAnswerIndex ? [index] : [],
  );
  const answerIndex = pickOne(choices, random);
  return answerIndex === undefined ? null : { game: 'cah', type: 'vote', answerIndex };
}
