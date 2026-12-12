import { describe, expect, it } from 'vitest';
import { PROTOCOL_VERSION, parseEnvelope } from './envelope';

describe('parseEnvelope', () => {
  it('aceita uma mensagem válida', () => {
    const message = { v: PROTOCOL_VERSION, type: 'ping', payload: { at: 1 } };
    expect(parseEnvelope(message)).toEqual(message);
  });

  it.each([
    ['versão diferente', { v: 999, type: 'ping', payload: null }],
    ['sem tipo', { v: PROTOCOL_VERSION, payload: null }],
    ['não é objeto', 'olá'],
  ])('rejeita mensagem inválida: %s', (_, message) => {
    expect(parseEnvelope(message)).toBeNull();
  });
});
