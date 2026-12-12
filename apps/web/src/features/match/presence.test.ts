import { presenceSchema } from '@cah/protocol';
import { describe, expect, it } from 'vitest';
import { isSamePresence, presenceOf } from './presence';

describe('presença do jogador local', () => {
  it('arredonda o olhar, para movimentos mínimos não virarem mensagem', () => {
    const a = presenceOf({ pointer: { x: 0.501, y: -0.2 }, isHoldingCards: false, hover: null });
    const b = presenceOf({ pointer: { x: 0.509, y: -0.21 }, isHoldingCards: false, hover: null });
    expect(isSamePresence(a, b)).toBe(true);
    expect(a.lookX).toBeCloseTo(0.5);
  });

  it('nunca passa dos limites aceitos pelo protocolo', () => {
    const presence = presenceOf({ pointer: { x: 3, y: -7 }, isHoldingCards: true, hover: 2 });
    expect(presenceSchema.safeParse(presence).success).toBe(true);
    expect(presence.lookX).toBe(1);
    expect(presence.lookY).toBe(-1);
  });

  it('sem mouse (2D ou durante as cenas), olha para a frente', () => {
    const presence = presenceOf({ pointer: null, isHoldingCards: true, hover: null });
    expect(presence).toMatchObject({ lookX: 0, lookY: 0 });
  });

  it('com as cartas na mesa, não tem carta em foco', () => {
    const presence = presenceOf({ pointer: null, isHoldingCards: false, hover: 3 });
    expect(presence).toMatchObject({ hands: 'resting', hover: null });
  });

  it('percebe quando algo mudou', () => {
    const base = presenceOf({ pointer: null, isHoldingCards: true, hover: 1 });
    expect(isSamePresence(base, { ...base, hover: 2 })).toBe(false);
    expect(isSamePresence(base, { ...base, hands: 'resting' })).toBe(false);
  });
});
