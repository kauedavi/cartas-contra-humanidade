import type { DataConnection } from 'peerjs';
import type { WireFrame } from './wire';

/** Envia sem deixar um erro de canal (já fechado, buffer cheio) derrubar o jogo. */
export function safeSend(conn: DataConnection, data: WireFrame): void {
  if (!conn.open) return; // canal fechando: a queda é tratada pelos eventos e pelo heartbeat
  try {
    void Promise.resolve(conn.send(data)).catch(() => undefined);
  } catch {
    // Canal fechado: a queda é tratada pelos eventos 'close' e pelo heartbeat.
  }
}

/** Envia uma mensagem do jogo, em fatias se ela for grande demais para um quadro só. */
export function sendPayload(
  conn: DataConnection,
  encode: (data: unknown) => WireFrame[],
  data: unknown,
): void {
  for (const piece of encode(data)) safeSend(conn, piece);
}

/**
 * Fecha a conexão. Com o canal aberto, usa `flush` para entregar o que estiver pendente
 * (ex.: a mensagem de "rejeitado"); fechado, só encerra (o flush tentaria enviar e daria erro).
 */
export function safeClose(conn: DataConnection): void {
  conn.close(conn.open ? { flush: true } : undefined);
}

/** Confere se é um erro do PeerJS de um tipo específico (ex.: 'unavailable-id'). */
export function isPeerError(error: unknown, type: string): boolean {
  return typeof error === 'object' && error !== null && 'type' in error && error.type === type;
}
