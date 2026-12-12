import { PROTOCOL_VERSION, type Presence } from '@cah/protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ROOM, identityFor, setupRoom } from './testing/setup';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const holding: Presence = { lookX: -0.5, lookY: -0.8, hands: 'holding', hover: 2 };
const resting: Presence = { lookX: 0.3, lookY: 0.1, hands: 'resting', hover: null };

describe('presença na mesa', () => {
  it('o olhar e as cartas de um jogador chegam aos outros', () => {
    const { host, join } = setupRoom();
    const ana = join(identityFor('Ana'));
    const bia = join(identityFor('Bia'));

    ana.session.setPresence(holding);
    host.setPresence(resting);

    expect(bia.session.readPresence()['id-Ana']).toEqual(holding);
    expect(bia.session.readPresence().host).toEqual(resting);
    expect(host.readPresence()['id-Ana']).toEqual(holding);
  });

  it('presença não re-renderiza a interface (não avisa o subscribe)', () => {
    const { join } = setupRoom();
    const ana = join(identityFor('Ana'));
    const bia = join(identityFor('Bia'));
    const listener = vi.fn();
    bia.session.subscribe(listener);
    ana.session.setPresence(holding);
    expect(listener).not.toHaveBeenCalled();
  });

  it('quem chega depois recebe a presença atual dos outros', () => {
    const { host, join } = setupRoom();
    join(identityFor('Ana')).session.setPresence(holding);
    host.setPresence(resting);
    const late = join(identityFor('Bia'));
    expect(late.session.readPresence()).toEqual({ 'id-Ana': holding, host: resting });
  });

  it('quem reconecta reenvia a própria presença', () => {
    const { host, join } = setupRoom();
    const ana = join(identityFor('Ana'));
    ana.session.setPresence(holding);
    ana.transport.simulateDrop();
    ana.session.setPresence(resting); // mudou enquanto estava fora
    ana.transport.simulateReconnect();
    expect(host.readPresence()['id-Ana']).toEqual(resting);
  });

  it('ignora presença inválida ou de quem não se identificou', () => {
    const { host, network } = setupRoom();
    const raw = network.connect(ROOM);
    raw.send({ v: PROTOCOL_VERSION, type: 'presence', presence: holding });
    raw.send({ v: PROTOCOL_VERSION, type: 'hello', identity: identityFor('Ana') });
    raw.send({ v: PROTOCOL_VERSION, type: 'presence', presence: { ...holding, lookX: 9 } });
    expect(host.readPresence()).toEqual({});
  });

  it('a presença de quem sai é esquecida', () => {
    const { host, join } = setupRoom();
    const ana = join(identityFor('Ana'));
    ana.session.setPresence(holding);
    ana.session.leave();
    expect(host.readPresence()).not.toHaveProperty('id-Ana');
  });
});
