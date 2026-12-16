import { DECKS } from '@cah/cards';
import { DEFAULT_SKIN } from '@cah/customization';
import { createSeededRandom } from '@cah/game-kit';
import type { GameView } from '@cah/protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAdminRoom } from './adminRoom';
import { INITIAL_BOTS } from './settings';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function openRoom() {
  return createAdminRoom({
    identity: { playerId: 'eu', name: 'Admin' },
    skin: DEFAULT_SKIN,
    random: createSeededRandom(7),
  });
}

function viewOf(room: ReturnType<typeof openRoom>): GameView {
  const { view } = room.session.getSnapshot();
  if (!view) throw new Error('A sala deveria ter uma visão');
  return view;
}

describe('sala de admin', () => {
  it('abre com você e os bots, já conectados', () => {
    const room = openRoom();
    expect(room.getState().bots).toHaveLength(INITIAL_BOTS);
    expect(viewOf(room).players).toHaveLength(INITIAL_BOTS + 1);
    expect(viewOf(room).players.every((p) => p.connected)).toBe(true);
  });

  it('os bots jogam sozinhos: no SUN, a vez sai deles e volta para você', () => {
    const room = openRoom();
    room.session.command({ type: 'selectGame', game: 'uno' });
    room.session.command({ type: 'startGame' });
    room.setSpeed('fast');

    for (let i = 0; i < 200; i++) {
      const { phase } = viewOf(room);
      if (phase.kind === 'turn' && phase.currentId === 'eu') break;
      vi.advanceTimersByTime(500);
    }
    const { phase } = viewOf(room);
    expect(phase.kind === 'turn' && phase.currentId).toBe('eu');
  });

  it('dá uma carta do SUN para a sua mão, como uma compra', () => {
    const room = openRoom();
    room.setSpeed('paused');
    room.session.command({ type: 'selectGame', game: 'uno' });
    room.session.command({ type: 'startGame' });
    const before = viewOf(room).hand.length;

    room.session.command({ type: 'grantCard', playerId: 'eu', cardId: 'wildDrawFour-a' });
    const hand = viewOf(room).hand;
    expect(hand).toHaveLength(before + 1);
    expect(hand.at(-1)).toMatchObject({ kind: 'wildDrawFour' });
  });

  it('dá uma carta do CAH para a mão de um bot (e dá para espiar a mão dele)', () => {
    const room = openRoom();
    room.setSpeed('paused');
    room.session.command({ type: 'startGame' });
    const bot = room.getState().bots[0]!;
    const views = [viewOf(room), ...room.getState().bots.map((b) => room.botView(b.id)!)];
    const taken = new Set(views.flatMap((v) => v.hand.map((c) => c.id)));
    const card = DECKS.flatMap((deck) => deck.white).find((c) => !taken.has(c.id))!;

    room.session.command({ type: 'grantCard', playerId: bot.id, cardId: card.id });
    expect(room.session.getSnapshot().lastError).toBeNull();
    expect(room.botView(bot.id)?.hand.at(-1)).toEqual(card);
  });

  it('não passa do limite de jogadores e tira bots da mesa', () => {
    const room = openRoom();
    let rejection = null;
    while (rejection === null) rejection = room.addBot();
    expect(rejection).toBe('room-full');
    expect(viewOf(room).players).toHaveLength(10);

    const leaving = room.getState().bots[0]!;
    room.removeBot(leaving.id);
    expect(viewOf(room).players.some((p) => p.id === leaving.id)).toBe(false);
    expect(room.getState().bots).toHaveLength(8);
  });

  it('sair da sala desliga os bots', () => {
    const room = openRoom();
    room.session.leave();
    expect(room.session.getSnapshot().status).toBe('closed');
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('nomes dos bots', () => {
  it('um bot novo pega o nome de quem saiu, sem repetir nome na mesa', () => {
    const room = openRoom();
    const first = room.getState().bots[0]!;
    room.removeBot(first.id);
    expect(room.addBot()).toBeNull();
    const names = viewOf(room).players.map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names).toContain(first.name);
  });
});
