/**
 * Formato interno do `net` em cima do canal WebRTC: separa as mensagens do jogo
 * dos sinais de vida (heartbeat), que só o `net` usa.
 */
export type WireFrame =
  { readonly k: 'msg'; readonly d: unknown } | { readonly k: 'ping' } | { readonly k: 'pong' };

/** Intervalo entre sinais de vida. */
export const HEARTBEAT_INTERVAL_MS = 2_000;
/** Sem sinal por esse tempo, a conexão é considerada morta. */
export const HEARTBEAT_TIMEOUT_MS = 8_000;

export function isWireFrame(data: unknown): data is WireFrame {
  if (typeof data !== 'object' || data === null || !('k' in data)) return false;
  const { k } = data;
  return k === 'ping' || k === 'pong' || (k === 'msg' && 'd' in data);
}

export const frame = (d: unknown): WireFrame => ({ k: 'msg', d });
export const PING: WireFrame = { k: 'ping' };
export const PONG: WireFrame = { k: 'pong' };
