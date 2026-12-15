import { DEFAULT_SKIN } from '@cah/customization';
import { createMemoryNetwork, type PeerId } from '@cah/net';
import { PROTOCOL_VERSION, encodeMessage, type HostMessage } from '@cah/protocol';
import { describe, expect, it } from 'vitest';
import { createRemoteSession } from './remote-session';

const identity = { playerId: 'p1', token: 'token-secreto-0123456789', name: 'Ana' };

/** Anfitrião falso, controlado à mão, para testar só o lado do jogador. */
function setup(now = () => 1_000, skin = DEFAULT_SKIN) {
  const network = createMemoryNetwork();
  const host = network.createHost('SALA1');
  const received: unknown[] = [];
  let peer: PeerId = '';
  host.onConnect((id) => (peer = id));
  host.onMessage((_, data) => received.push(data));

  const transport = network.connect('SALA1');
  const changes: string[] = [];
  const session = createRemoteSession({
    transport,
    roomCode: 'SALA1',
    identity,
    skin,
    now,
    onIdentityChange: (id) => changes.push(id),
  });
  const reply = (message: HostMessage) => host.send(peer, encodeMessage(message));
  return { host, transport, session, received, reply, changes };
}

describe('sessão do jogador', () => {
  it('se identifica ao conectar e fica "connected" só depois do welcome', () => {
    const { session, received, reply } = setup();
    expect(received).toEqual([{ v: PROTOCOL_VERSION, type: 'hello', identity }]);
    expect(session.getSnapshot().status).toBe('connecting');

    reply({ type: 'welcome', playerId: 'p1', hostId: 'h1', game: 'cah' });
    expect(session.getSnapshot().status).toBe('connected');
  });

  it('sabe quem é o anfitrião só depois do welcome (pode mudar numa migração)', () => {
    const { session, reply } = setup();
    expect(session.getSnapshot().hostId).toBeNull();
    reply({ type: 'welcome', playerId: 'p1', hostId: 'h1', game: 'cah' });
    expect(session.getSnapshot().hostId).toBe('h1');
    reply({ type: 'welcome', playerId: 'p1', hostId: 'h2', game: 'cah' });
    expect(session.getSnapshot().hostId).toBe('h2');
  });

  it('adota o id devolvido pelo anfitrião (jogador recuperado pelo nome)', () => {
    const { session, reply, changes } = setup();
    reply({ type: 'welcome', playerId: 'id-antigo', hostId: 'h1', game: 'cah' });
    expect(session.getSnapshot().playerId).toBe('id-antigo');
    expect(changes).toEqual(['id-antigo']);
  });

  it('não envia jogadas antes de ser aceito', () => {
    const { session, received } = setup();
    session.send({ game: 'cah', type: 'revealNext' });
    expect(received).toHaveLength(1); // só o hello
  });

  it('envia jogadas e limpa o último erro na próxima tentativa', () => {
    const { session, received, reply } = setup();
    reply({ type: 'welcome', playerId: 'p1', hostId: 'h1', game: 'cah' });
    reply({ type: 'intentRejected', error: 'not-czar' });
    expect(session.getSnapshot().lastError).toBe('not-czar');

    session.send({ game: 'cah', type: 'revealNext' });
    expect(session.getSnapshot().lastError).toBeNull();
    expect(received.at(-1)).toEqual({
      v: PROTOCOL_VERSION,
      type: 'intent',
      intent: { game: 'cah', type: 'revealNext' },
    });
  });

  it('rejeitado: guarda o motivo e fecha a conexão', () => {
    const { session, transport, reply } = setup();
    reply({ type: 'rejected', reason: 'room-full' });
    expect(session.getSnapshot()).toMatchObject({ status: 'rejected', rejection: 'room-full' });
    expect(transport.status).toBe('closed');
  });

  it('anfitrião com outra versão do site: rejeita com "version-mismatch"', () => {
    const { session, host } = setup();
    host.send('peer-1', { v: PROTOCOL_VERSION + 1, type: 'welcome', playerId: 'p1', hostId: 'h1' });
    expect(session.getSnapshot().rejection).toBe('version-mismatch');
  });

  it('ignora mensagens inválidas do anfitrião', () => {
    const { session, host } = setup();
    host.send('peer-1', { v: PROTOCOL_VERSION, type: 'state', view: 'lixo', hostNow: 0 });
    expect(session.getSnapshot().view).toBeNull();
  });

  it('mostra "reconnecting" na queda e se identifica de novo ao voltar', () => {
    const { session, transport, received, reply } = setup();
    reply({ type: 'welcome', playerId: 'p1', hostId: 'h1', game: 'cah' });
    transport.simulateDrop();
    expect(session.getSnapshot().status).toBe('reconnecting');

    transport.simulateReconnect();
    expect(received.filter((m) => (m as { type: string }).type === 'hello')).toHaveLength(2);
  });

  it('envia a skin só depois de ser aceito, e de novo ao trocar', () => {
    const { session, received, reply } = setup();
    session.setSkin({ ...DEFAULT_SKIN, hat: 'cap' });
    expect(received).toHaveLength(1); // só o hello

    reply({ type: 'welcome', playerId: 'p1', hostId: 'h1', game: 'cah' });
    expect(received.at(-1)).toMatchObject({ type: 'setSkin', skin: { hat: 'cap' } });
    session.setSkin({ ...DEFAULT_SKIN, hat: 'crown' });
    expect(received.at(-1)).toMatchObject({ type: 'setSkin', skin: { hat: 'crown' } });
  });

  it('guarda as skins recebidas do anfitrião', () => {
    const { session, reply } = setup();
    reply({ type: 'skin', playerId: 'p2', skin: { ...DEFAULT_SKIN, hat: 'halo' } });
    expect(session.getSnapshot().skins.p2?.hat).toBe('halo');
  });

  it('sala fechada pelo anfitrião vira "connection-lost"', () => {
    const { session, host, reply } = setup();
    reply({ type: 'welcome', playerId: 'p1', hostId: 'h1', game: 'cah' });
    host.close();
    expect(session.getSnapshot()).toMatchObject({
      status: 'closed',
      closeReason: 'connection-lost',
    });
  });

  it('sala inexistente vira "room-not-found"', () => {
    const transport = createMemoryNetwork().connect('NADA0');
    const session = createRemoteSession({ transport, roomCode: 'NADA0', identity });
    expect(session.getSnapshot()).toMatchObject({
      status: 'closed',
      closeReason: 'room-not-found',
    });
  });

  it('sair avisa o anfitrião e fecha a sessão', () => {
    const { session, received, reply } = setup();
    reply({ type: 'welcome', playerId: 'p1', hostId: 'h1', game: 'cah' });
    session.leave();
    expect(received.at(-1)).toEqual({ v: PROTOCOL_VERSION, type: 'leave' });
    expect(session.getSnapshot()).toMatchObject({ status: 'closed', closeReason: 'left' });
  });
});
