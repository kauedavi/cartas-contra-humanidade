import type { WhiteCard } from './cards';

export type PlayerId = string;

/**
 * - `active`: participa das rodadas.
 * - `waiting`: entrou no meio da partida; vira `active` no início da próxima rodada.
 */
export type PlayerStatus = 'active' | 'waiting';

export interface Player {
  readonly id: PlayerId;
  readonly name: string;
  readonly score: number;
  readonly hand: readonly WhiteCard[];
  readonly status: PlayerStatus;
  /** `false` enquanto a conexão do jogador estiver caída (mão e pontos são preservados). */
  readonly connected: boolean;
  /** Rodada da última troca de cartas ("Trocar cartas"); `null` = ainda não trocou. */
  readonly lastHandSwapRound: number | null;
}

export const MAX_NAME_LENGTH = 20;

/** Pode ser Czar ou jogar cartas nesta rodada? */
export function isEligible(player: Player): boolean {
  return player.status === 'active' && player.connected;
}

export function findPlayer(players: readonly Player[], id: PlayerId): Player | undefined {
  return players.find((player) => player.id === id);
}

/** Devolve uma nova lista com o jogador `id` substituído pelo resultado de `update`. */
export function updatePlayer(
  players: readonly Player[],
  id: PlayerId,
  update: (player: Player) => Player,
): readonly Player[] {
  return players.map((player) => (player.id === id ? update(player) : player));
}

export function createPlayer(id: PlayerId, name: string, status: PlayerStatus): Player {
  return { id, name, score: 0, hand: [], status, connected: true, lastHandSwapRound: null };
}
