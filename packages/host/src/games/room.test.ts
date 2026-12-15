import { createSeededRandom } from '@cah/game-kit';
import type { GameSession } from '@cah/protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGameHost } from '../game-host';
import { ROOM, TEST_DECK, identityFor, setupRoomWith, viewOf } from '../testing/setup';
import { roomGame } from './room';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const gameOf = (session: GameSession) => viewOf(session).game;

/** Sala com os dois jogos, começando no CAH, com o anfitrião, Ana e Bia. */
function room(options: { lobbyGraceMs?: number } = {}) {
  const setup = setupRoomWith(roomGame({ decks: [TEST_DECK] }), {
    random: createSeededRandom(5),
    timing: { lobbyGraceMs: options.lobbyGraceMs ?? 30_000 },
  });
  const ana = setup.join(identityFor('Ana'));
  const bia = setup.join(identityFor('Bia'));
  return { ...setup, ana, bia };
}

describe('trocar de jogo no lobby', () => {
  it('a sala começa no CAH e troca para o SUN com os mesmos jogadores', () => {
    const { host, ana } = room();
    expect(gameOf(ana.session)).toBe('cah');

    host.command({ type: 'selectGame', game: 'uno' });

    expect(gameOf(host)).toBe('uno');
    expect(gameOf(ana.session)).toBe('uno');
    expect(viewOf(ana.session).players.map((p) => p.name)).toEqual(['Anfitrião', 'Ana', 'Bia']);
    expect(viewOf(ana.session).phase.kind).toBe('lobby');
  });

  it('quem estava caído continua caído e perde o lugar se não voltar', () => {
    const { host, ana } = room({ lobbyGraceMs: 5_000 });
    ana.transport.simulateDrop();
    host.command({ type: 'selectGame', game: 'uno' });
    expect(viewOf(host).players.find((p) => p.name === 'Ana')?.connected).toBe(false);

    vi.advanceTimersByTime(5_001);
    expect(viewOf(host).players.map((p) => p.name)).toEqual(['Anfitrião', 'Bia']);
  });

  it('só troca no lobby', () => {
    const { host } = room();
    host.command({ type: 'startGame' });
    host.command({ type: 'selectGame', game: 'uno' });
    expect(gameOf(host)).toBe('cah');
    expect(host.getSnapshot().lastError).toBe('wrong-phase');
  });

  it('depois da troca, a partida do SUN roda com prazos e jogadas do SUN', () => {
    const { host, ana } = room();
    host.command({ type: 'selectGame', game: 'uno' });
    host.command({ type: 'startGame' });
    const view = viewOf(host);
    if (view.game !== 'uno' || view.phase.kind !== 'turn') throw new Error('fase inesperada');
    const first = view.phase.currentId;

    vi.advanceTimersByTime(30_000 + 100);
    const after = viewOf(host);
    if (after.game !== 'uno' || after.phase.kind !== 'turn') throw new Error('fase inesperada');
    expect(after.phase.currentId).not.toBe(first);

    ana.session.send({ game: 'cah', type: 'revealNext' });
    expect(ana.session.getSnapshot().lastError).toBe('wrong-game');
  });

  it('volta para o CAH e aceita as regras do CAH', () => {
    const { host } = room();
    host.command({ type: 'selectGame', game: 'uno' });
    host.command({ type: 'selectGame', game: 'cah' });
    const view = viewOf(host);
    if (view.game !== 'cah') throw new Error('jogo inesperado');

    host.command({
      type: 'updateSettings',
      game: 'cah',
      settings: { ...view.settings, pointsToWin: 3 },
    });
    expect(host.getSnapshot().lastError).toBeNull();
    const updated = viewOf(host);
    expect(updated.game === 'cah' && updated.settings.pointsToWin).toBe(3);
  });

  it('na migração, o novo anfitrião continua no jogo da visão', () => {
    const { network, host, ana, bia } = room();
    host.command({ type: 'selectGame', game: 'uno' });
    const snapshot = ana.session.getSnapshot();
    const restore = { view: viewOf(ana.session), skins: snapshot.skins, chat: [] };
    network.crashHost(ROOM);
    ana.session.leave();

    const newHost = createGameHost({
      transport: network.createHost(ROOM),
      game: roomGame({ decks: [TEST_DECK] }),
      host: { playerId: 'id-Ana', name: 'Ana' },
      restore,
    });
    bia.transport.simulateReconnect();
    expect(gameOf(bia.session)).toBe('uno');
    expect(bia.session.getSnapshot().hostId).toBe('id-Ana');
    newHost.leave();
  });
});
