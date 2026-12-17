import type { UnoCard } from './cards';

export type PlayerId = string;

/**
 * - `active`: está na mão atual (recebeu cartas);
 * - `waiting`: assiste; entra no início da próxima mão (RU-20).
 */
export type UnoPlayerStatus = 'active' | 'waiting';

export interface UnoPlayer {
  readonly id: PlayerId;
  readonly name: string;
  readonly score: number;
  readonly hand: readonly UnoCard[];
  readonly status: UnoPlayerStatus;
  /** `false` enquanto a conexão estiver caída (mão e pontos são preservados). */
  readonly connected: boolean;
  /** Já avisou "SUN!" (RU-08). Volta a `false` quando o jogador compra cartas. */
  readonly calledLastCard: boolean;
}

export const MAX_NAME_LENGTH = 20;

/** Está na mão atual (mesmo se caiu)? Vale para o jogador do estado e o da visão. */
export function isInHand(player: Pick<UnoPlayer, 'status'>): boolean {
  return player.status === 'active';
}

/** Recebe a vez quando chegar a hora? (está na mão e conectado) */
export function isInTurnOrder(player: UnoPlayer): boolean {
  return isInHand(player) && player.connected;
}

export function findPlayer(players: readonly UnoPlayer[], id: PlayerId): UnoPlayer | undefined {
  return players.find((player) => player.id === id);
}

/** Devolve uma nova lista com o jogador `id` substituído pelo resultado de `update`. */
export function updatePlayer(
  players: readonly UnoPlayer[],
  id: PlayerId,
  update: (player: UnoPlayer) => UnoPlayer,
): readonly UnoPlayer[] {
  return players.map((player) => (player.id === id ? update(player) : player));
}

export function createPlayer(id: PlayerId, name: string, status: UnoPlayerStatus): UnoPlayer {
  return { id, name, score: 0, hand: [], status, connected: true, calledLastCard: false };
}
