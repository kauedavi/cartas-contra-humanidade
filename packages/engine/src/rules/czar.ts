import { isEligible, type Player, type PlayerId } from '../players';
import type { RandomSource } from '@cah/game-kit';
import type { GameState } from '../state';

/** Escolhe o Czar da próxima rodada conforme a configuração de rodízio. */
export function chooseCzar(state: GameState, random: RandomSource): PlayerId {
  const { players, lastCzarId, lastRoundWinnerId, settings } = state;
  const eligible = players.filter(isEligible);
  if (eligible.length === 0) throw new Error('chooseCzar chamado sem jogadores elegíveis');

  if (lastCzarId === null || settings.czarRotation === 'random') {
    return pickRandom(eligible, random).id;
  }

  switch (settings.czarRotation) {
    case 'clockwise':
      return nextInSeatOrder(players, lastCzarId, 1);
    case 'counterclockwise':
      return nextInSeatOrder(players, lastCzarId, -1);
    case 'roundWinner': {
      const winner = eligible.find((player) => player.id === lastRoundWinnerId);
      return winner?.id ?? nextInSeatOrder(players, lastCzarId, 1);
    }
  }
}

/**
 * Próximo jogador elegível a partir de `fromId`, andando `step` lugares por vez.
 * Se `fromId` saiu da partida, começa do primeiro lugar.
 */
function nextInSeatOrder(players: readonly Player[], fromId: PlayerId, step: 1 | -1): PlayerId {
  const count = players.length;
  const start = players.findIndex((player) => player.id === fromId);

  for (let offset = 1; offset <= count; offset++) {
    const index = (((start + offset * step) % count) + count) % count;
    const candidate = players[index];
    if (candidate && isEligible(candidate)) return candidate.id;
  }
  throw new Error('nextInSeatOrder não encontrou jogador elegível');
}

function pickRandom<T>(items: readonly T[], random: RandomSource): T {
  const item = items[Math.floor(random() * items.length)];
  if (item === undefined) throw new Error('pickRandom chamado com lista vazia');
  return item;
}
