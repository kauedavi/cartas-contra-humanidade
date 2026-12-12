import { describe, expect, it } from 'vitest';
import {
  MAX_PART_CHARS,
  MAX_PARTS,
  createFrameEncoder,
  createReassembler,
  isWireFrame,
  payloadOf,
  type PartFrame,
  type WireFrame,
} from './wire';

/** Simula o envio: cada quadro vira JSON e volta, como no canal do PeerJS. */
function deliver(frames: readonly WireFrame[]): WireFrame[] {
  return frames.map((item) => {
    const decoded: unknown = JSON.parse(JSON.stringify(item));
    if (!isWireFrame(decoded)) throw new Error('quadro inválido');
    return decoded;
  });
}

function receiveAll(frames: readonly WireFrame[]): unknown[] {
  const reassemble = createReassembler();
  return frames.flatMap((item) => {
    const payload = payloadOf(item, reassemble);
    return payload.complete ? [payload.data] : [];
  });
}

const bigMessage = { type: 'skin', image: `data:image/webp;base64,${'Áé"\\'.repeat(20_000)}` };

describe('fatiamento de mensagens', () => {
  it('mensagem pequena vai inteira, num quadro só', () => {
    const frames = createFrameEncoder()({ type: 'leave' });
    expect(frames).toEqual([{ k: 'msg', d: { type: 'leave' } }]);
    expect(receiveAll(deliver(frames))).toEqual([{ type: 'leave' }]);
  });

  it('mensagem grande é fatiada e remontada igual', () => {
    const frames = createFrameEncoder()(bigMessage);
    expect(frames.length).toBeGreaterThan(1);
    expect(receiveAll(deliver(frames))).toEqual([bigMessage]);
  });

  it('nenhuma fatia passa do limite do canal JSON do PeerJS (16.300 bytes)', () => {
    const nasty = { s: '\u0001'.repeat(MAX_PART_CHARS * 3) };
    for (const item of createFrameEncoder()(nasty)) {
      expect(new TextEncoder().encode(JSON.stringify(item)).byteLength).toBeLessThan(16_300);
    }
  });

  it('remonta mesmo com as fatias fora de ordem e mensagens intercaladas', () => {
    const encode = createFrameEncoder();
    const first = deliver(encode(bigMessage));
    const second = deliver(encode({ ...bigMessage, type: 'outra' }));
    const mixed = [...first.slice(1), ...second.reverse(), first[0]!];
    expect(receiveAll(mixed)).toEqual([{ ...bigMessage, type: 'outra' }, bigMessage]);
  });

  it('fatia repetida não completa a mensagem antes da hora', () => {
    const frames = deliver(createFrameEncoder()(bigMessage));
    const duplicated = [frames[0]!, frames[0]!, ...frames.slice(1)];
    expect(receiveAll(duplicated)).toEqual([bigMessage]);
  });

  it('descarta fatias inconsistentes ou com conteúdo inválido', () => {
    const reassemble = createReassembler();
    const part = (i: number, n: number, s: string): PartFrame => ({ k: 'part', id: 7, i, n, s });
    expect(reassemble(part(0, 2, '{"a":'))).toEqual({ complete: false });
    expect(reassemble(part(1, 3, '1}'))).toEqual({ complete: false }); // mudou o total
    expect(reassemble(part(0, 1, '{quebrado'))).toEqual({ complete: false });
  });

  it.each([
    ['total acima do máximo', { k: 'part', id: 1, i: 0, n: MAX_PARTS + 1, s: '' }],
    ['índice fora do total', { k: 'part', id: 1, i: 2, n: 2, s: '' }],
    ['fatia grande demais', { k: 'part', id: 1, i: 0, n: 1, s: 'x'.repeat(MAX_PART_CHARS + 1) }],
    ['sem texto', { k: 'part', id: 1, i: 0, n: 1 }],
  ])('recusa quadro de fatia inválido: %s', (_, data) => {
    expect(isWireFrame(data)).toBe(false);
  });
});
