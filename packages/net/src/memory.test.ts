import { describe, expect, it, vi } from 'vitest';
import { createMemoryNetwork } from './memory';

describe('rede em memória', () => {
  it('entrega mensagens nos dois sentidos', () => {
    const network = createMemoryNetwork();
    const host = network.createHost('ABCDE');
    const fromClients = vi.fn();
    host.onMessage(fromClients);

    let peer = '';
    host.onConnect((id) => (peer = id));
    const client = network.connect('ABCDE');
    const fromHost = vi.fn();
    client.onMessage(fromHost);

    client.send('oi');
    host.send(peer, 'olá');

    expect(client.status).toBe('connected');
    expect(fromClients).toHaveBeenCalledWith(peer, 'oi');
    expect(fromHost).toHaveBeenCalledWith('olá');
  });

  it('sala inexistente fecha com "room-not-found"', () => {
    const client = createMemoryNetwork().connect('NADA0');
    expect(client.status).toBe('closed');
    expect(client.closeReason).toBe('room-not-found');
  });

  it('queda e reconexão geram uma nova conexão no anfitrião', () => {
    const network = createMemoryNetwork();
    const host = network.createHost('ABCDE');
    const events: string[] = [];
    host.onConnect((id) => events.push(`+${id}`));
    host.onDisconnect((id) => events.push(`-${id}`));

    const client = network.connect('ABCDE');
    client.simulateDrop();
    expect(client.status).toBe('reconnecting');
    client.simulateReconnect();

    expect(client.status).toBe('connected');
    expect(events).toEqual(['+peer-1', '-peer-1', '+peer-2']);
  });

  it('quando o anfitrião fecha a sala, os jogadores ficam sem conexão', () => {
    const network = createMemoryNetwork();
    const host = network.createHost('ABCDE');
    const client = network.connect('ABCDE');
    host.close();
    expect(client.status).toBe('closed');
    expect(client.closeReason).toBe('connection-lost');
  });

  it('anfitrião que some deixa os jogadores reconectando, e outro pode assumir o código', () => {
    const network = createMemoryNetwork();
    network.createHost('SALA');
    const client = network.connect('SALA');

    network.crashHost('SALA');
    expect(client.status).toBe('reconnecting');

    const successor = network.createHost('SALA');
    const connected: string[] = [];
    successor.onConnect((peer) => connected.push(peer));
    client.simulateReconnect();
    expect(client.status).toBe('connected');
    expect(connected).toHaveLength(1);
  });
});
