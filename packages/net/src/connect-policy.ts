import type { CloseReason } from './transport';

/** Desiste da primeira conexão depois desse tempo. */
export const FIRST_CONNECT_GIVE_UP_MS = 25_000;
/**
 * Depois de uma queda (ou voltando após recarregar a página), tenta voltar por até esse tempo.
 * Cobre a migração de anfitrião (RF-07): o aviso leva alguns segundos, e assumir a sala pode
 * levar até ~1 min se o anfitrião antigo caiu sem fechar a aba.
 */
export const RECONNECT_GIVE_UP_MS = 90_000;

/** O que se sabe das tentativas de conexão com o anfitrião até agora. */
export interface ConnectHistory {
  /** Já esteve conectado ao anfitrião alguma vez. */
  readonly everConnected: boolean;
  /** Já conseguiu falar com o servidor de sinalização (que apresenta os navegadores). */
  readonly reachedServer: boolean;
  /** O servidor já respondeu que não existe sala com esse código. */
  readonly roomWasMissing: boolean;
  /**
   * Voltando para a sala depois de recarregar a página (F5). Se a sala sumiu, pode ser que o
   * anfitrião tenha saído e alguém esteja para assumir: vale esperar, como numa queda.
   */
  readonly isResuming: boolean;
}

/** Está tentando voltar para uma sala em que já estava (e não entrando pela primeira vez)? */
export function isReturning(history: ConnectHistory): boolean {
  return history.everConnected || history.isResuming;
}

/**
 * "Não existe sala com esse código" encerra na hora? Só quando é a primeira entrada:
 * para quem já estava na sala, é o anfitrião que saiu e outro jogador pode assumir o código.
 */
export function givesUpOnMissingRoom(history: ConnectHistory): boolean {
  return !isReturning(history);
}

/** Por quanto tempo insistir antes de desistir. */
export function giveUpAfterMs(history: ConnectHistory): number {
  return isReturning(history) ? RECONNECT_GIVE_UP_MS : FIRST_CONNECT_GIVE_UP_MS;
}

/** Por que desistimos (para a interface explicar o problema certo). */
export function giveUpReason(history: ConnectHistory): CloseReason {
  if (history.everConnected) return 'connection-lost';
  if (!history.reachedServer) return 'server-unreachable';
  return history.roomWasMissing ? 'room-not-found' : 'host-unreachable';
}
