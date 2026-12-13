import { DEFAULT_SKIN } from '@cah/customization';
import { encodeMessage, type GameSession } from '@cah/protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGameHost } from './game-host';
import { ROOM, TEST_DECK, identityFor, setupRoom, viewOf } from './testing/setup';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const skinOfAna = { ...DEFAULT_SKIN, hat: 'pirate' } as const;

/** Sala com 4 jogadores (anfitrião, Ana, Bia e Caio) e a partida começada. */
function roomInGame() {
  const room = setupRoom();
  const ana = room.join(identityFor('Ana'), skinOfAna);
  const bia = room.join(identityFor('Bia'));
  const caio = room.join(identityFor('Caio'));
  room.host.command({ type: 'startGame' });
  return { ...room, ana, bia, caio };
}

/** Ana assume a sala com o que ela sabia, como o botão "Assumir controle" faz. */
function anaTakesOver(network: ReturnType<typeof setupRoom>['network'], anaSession: GameSession) {
  const snapshot = anaSession.getSnapshot();
  const restore = { view: viewOf(anaSession), skins: snapshot.skins, chat: anaSession.getChat() };
  anaSession.leave();
  return createGameHost({
    transport: network.createHost(ROOM),
    decks: [TEST_DECK],
    host: { playerId: 'id-Ana', name: 'Ana' },
    restore,
  });
}

describe('migração de anfitrião (RF-07)', () => {
  it('quem assume vira anfitrião; os outros voltam com mão e pontos preservados', () => {
    const { network, host, ana, bia, caio } = roomInGame();
    host.sendChat('vou cair já já');
    const handOfBia = viewOf(bia.session).hand;
    const scores = viewOf(ana.session).players.map((p) => [p.name, p.score]);

    network.crashHost(ROOM);
    expect(bia.session.getSnapshot().status).toBe('reconnecting');

    expect(bia.session.getSnapshot().hostId).toBe('host');
    const newHost = anaTakesOver(network, ana.session);
    expect(newHost.getSnapshot()).toMatchObject({
      isHost: true,
      playerId: 'id-Ana',
      hostId: 'id-Ana',
    });
    expect(viewOf(newHost).phase.kind).toBe('waitingForPlayers');

    bia.transport.simulateReconnect();
    caio.transport.simulateReconnect();

    const view = viewOf(bia.session);
    expect(bia.session.getSnapshot()).toMatchObject({ status: 'connected', hostId: 'id-Ana' });
    expect(view.hand).toEqual(handOfBia);
    expect(view.phase.kind).toBe('playing');
    expect(view.players.map((p) => [p.name, p.score])).toEqual(scores);
    expect(view.players.find((p) => p.name === 'Anfitrião')?.connected).toBe(false);
  });

  it('o novo anfitrião mantém o chat e as skins da sala', () => {
    const { network, host, ana, bia } = roomInGame();
    host.sendChat('oi gente');
    network.crashHost(ROOM);

    const newHost = anaTakesOver(network, ana.session);
    bia.transport.simulateReconnect();

    expect(newHost.getChat().map((m) => m.text)).toEqual(['oi gente']);
    expect(bia.session.getChat().map((m) => m.text)).toEqual(['oi gente']);
    expect(bia.session.getSnapshot().skins['id-Ana']).toMatchObject({ hat: 'pirate' });
  });

  it('o antigo anfitrião pode voltar como jogador', () => {
    const { network, ana } = roomInGame();
    network.crashHost(ROOM);
    const newHost = anaTakesOver(network, ana.session);

    const oldHost = network.connect(ROOM);
    const identity = { ...identityFor('Anfitrião'), playerId: 'host' };
    oldHost.send(encodeMessage({ type: 'hello', identity }));
    expect(viewOf(newHost).players.find((p) => p.id === 'host')?.connected).toBe(true);
  });

  it('no lobby, quem não volta a tempo perde o lugar', () => {
    const room = setupRoom({ timing: { lobbyGraceMs: 5_000 } });
    const ana = room.join(identityFor('Ana'));
    const bia = room.join(identityFor('Bia'));
    room.network.crashHost(ROOM);

    const newHost = createGameHost({
      transport: room.network.createHost(ROOM),
      decks: [TEST_DECK],
      host: { playerId: 'id-Ana', name: 'Ana' },
      restore: { view: viewOf(ana.session), skins: {}, chat: [] },
      timing: { lobbyGraceMs: 5_000 },
    });
    ana.session.leave();
    bia.transport.simulateReconnect();
    vi.advanceTimersByTime(5_001);

    expect(viewOf(newHost).players.map((p) => p.name)).toEqual(['Ana', 'Bia']);
  });
});
