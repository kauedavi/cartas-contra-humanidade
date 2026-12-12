/**
 * Formato interno do `net` em cima do canal WebRTC: separa as mensagens do jogo
 * dos sinais de vida (heartbeat), que só o `net` usa, e fatia mensagens grandes.
 */
export type WireFrame =
  | { readonly k: 'msg'; readonly d: unknown }
  /** Pedaço `i` de `n` de uma mensagem grande (o JSON dela, cortado em fatias de texto). */
  | PartFrame
  | { readonly k: 'ping' }
  | { readonly k: 'pong' };

export interface PartFrame {
  readonly k: 'part';
  readonly id: number;
  readonly i: number;
  readonly n: number;
  readonly s: string;
}

/** Intervalo entre sinais de vida. */
export const HEARTBEAT_INTERVAL_MS = 2_000;
/** Sem sinal por esse tempo, a conexão é considerada morta. */
export const HEARTBEAT_TIMEOUT_MS = 8_000;

/**
 * Tamanho de cada fatia, em caracteres.
 * O canal JSON do PeerJS recusa mensagens com 16.300 bytes ou mais. No pior caso, um caractere
 * vira 6 bytes no JSON (ex.: `\u0001`), então 2.500 caracteres nunca passam de ~15.000 bytes.
 */
export const MAX_PART_CHARS = 2_500;
/** Maior mensagem aceita (em fatias): a foto do rosto cabe com folga. */
export const MAX_PARTS = 120;
/** Mensagens fatiadas incompletas guardadas ao mesmo tempo por conexão. */
const MAX_PENDING_MESSAGES = 4;

export function isWireFrame(data: unknown): data is WireFrame {
  if (typeof data !== 'object' || data === null || !('k' in data)) return false;
  const { k } = data;
  if (k === 'part') return isPartFrame(data);
  return k === 'ping' || k === 'pong' || (k === 'msg' && 'd' in data);
}

function isPartFrame(data: object): data is PartFrame {
  if (!('id' in data && 'i' in data && 'n' in data && 's' in data)) return false;
  const { id, i, n, s } = data;
  return (
    Number.isSafeInteger(id) &&
    typeof n === 'number' &&
    typeof i === 'number' &&
    Number.isInteger(n) &&
    Number.isInteger(i) &&
    n >= 1 &&
    n <= MAX_PARTS &&
    i >= 0 &&
    i < n &&
    typeof s === 'string' &&
    s.length <= MAX_PART_CHARS
  );
}

const frame = (d: unknown): WireFrame => ({ k: 'msg', d });
export const PING: WireFrame = { k: 'ping' };
export const PONG: WireFrame = { k: 'pong' };

/**
 * Cria o codificador de uma conexão: mensagens pequenas vão inteiras;
 * as grandes (ex.: a foto do rosto) são cortadas em fatias numeradas.
 */
export function createFrameEncoder() {
  let nextId = 0;
  return (data: unknown): WireFrame[] => {
    const json = JSON.stringify(data);
    if (json.length <= MAX_PART_CHARS) return [frame(data)];

    const id = nextId++;
    const n = Math.ceil(json.length / MAX_PART_CHARS);
    return Array.from({ length: n }, (_, i) => ({
      k: 'part' as const,
      id,
      i,
      n,
      s: json.slice(i * MAX_PART_CHARS, (i + 1) * MAX_PART_CHARS),
    }));
  };
}

export type ReassembleResult =
  { readonly complete: true; readonly data: unknown } | { readonly complete: false };

const INCOMPLETE: ReassembleResult = { complete: false };

/**
 * Junta as fatias recebidas de UMA conexão. Devolve a mensagem quando a última fatia chega.
 * Fatias inconsistentes ou mensagens antigas demais são descartadas (dado da rede não é confiável).
 */
export function createReassembler() {
  const pending = new Map<number, { readonly parts: (string | undefined)[]; received: number }>();

  return (part: PartFrame): ReassembleResult => {
    let entry = pending.get(part.id);
    if (entry && entry.parts.length !== part.n) {
      pending.delete(part.id);
      return INCOMPLETE;
    }
    if (!entry) {
      if (pending.size >= MAX_PENDING_MESSAGES) {
        const oldest = pending.keys().next().value;
        if (oldest !== undefined) pending.delete(oldest);
      }
      entry = { parts: Array.from({ length: part.n }), received: 0 };
      pending.set(part.id, entry);
    }
    if (entry.parts[part.i] === undefined) entry.received++;
    entry.parts[part.i] = part.s;
    if (entry.received < part.n) return INCOMPLETE;

    pending.delete(part.id);
    try {
      return { complete: true, data: JSON.parse(entry.parts.join('')) };
    } catch {
      return INCOMPLETE;
    }
  };
}

/** Conteúdo de jogo de um quadro recebido: a mensagem inteira, ou a última fatia que a completa. */
export function payloadOf(
  received: WireFrame,
  reassemble: (part: PartFrame) => ReassembleResult,
): ReassembleResult {
  switch (received.k) {
    case 'msg':
      return { complete: true, data: received.d };
    case 'part':
      return reassemble(received);
    case 'ping':
    case 'pong':
      return INCOMPLETE;
  }
}
