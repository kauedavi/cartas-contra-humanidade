import { describe, expect, it } from 'vitest';
import { UNO_DECK_SIZE } from '../packs';
import { DISCONNECTED_TURN_GRACE_MS, UNO_HAND_SIZE } from '../settings';
import {
  act,
  countCards,
  ctx,
  expectError,
  handIds,
  rigged,
  topId,
  turnOf,
} from '../testing/fixtures';

const three = (settings = {}) =>
  rigged({
    hands: [
      ['pink-7-a', 'cyan-3-a'],
      ['yellow-1-a', 'yellow-2-a'],
      ['purple-4-a', 'purple-5-a'],
    ],
    top: 'pink-5-a',
    settings,
  });

const two = () =>
  rigged({
    hands: [
      ['pink-7-a', 'cyan-3-a'],
      ['yellow-1-a', 'yellow-2-a'],
    ],
    top: 'pink-5-a',
  });

const disconnect = (playerId: string) =>
  ({ type: 'setConnected', playerId, connected: false }) as const;
const reconnect = (playerId: string) =>
  ({ type: 'setConnected', playerId, connected: true }) as const;

describe('queda fora da própria vez (RU-21)', () => {
  it('mantém a mão e pula quem caiu quando chega a vez dele', () => {
    const state = act(three(), disconnect('p2'));
    expect(handIds(state, 'p2')).toEqual(['yellow-1-a', 'yellow-2-a']);
    const after = act(state, { type: 'playCard', playerId: 'p1', cardId: 'pink-7-a' });
    expect(turnOf(after).currentId).toBe('p3');
  });

  it('quem volta recebe a vez normalmente', () => {
    const state = act(act(three(), disconnect('p2')), reconnect('p2'));
    const after = act(state, { type: 'playCard', playerId: 'p1', cardId: 'pink-7-a' });
    expect(turnOf(after).currentId).toBe('p2');
  });
});

describe('queda na própria vez (RU-22)', () => {
  it('dá uma folga curta e depois pula a vez, sem comprar', () => {
    const now = 5_000;
    const state = act(three(), disconnect('p1'), ctx(now));
    const graceEnd = now + DISCONNECTED_TURN_GRACE_MS;
    expect(turnOf(state)).toMatchObject({ currentId: 'p1', deadline: graceEnd });

    expectError(state, { type: 'timeout' }, 'deadline-not-reached', ctx(graceEnd - 1));
    const skipped = act(state, { type: 'timeout' }, ctx(graceEnd));
    expect(handIds(skipped, 'p1')).toHaveLength(2);
    expect(turnOf(skipped).currentId).toBe('p2');
  });

  it('mesmo sem prazo por vez, a folga vale', () => {
    const state = act(three({ turnSeconds: null }), disconnect('p1'), ctx(1_000));
    expect(turnOf(state).deadline).toBe(1_000 + DISCONNECTED_TURN_GRACE_MS);
  });

  it('quem volta a tempo ganha um prazo novo', () => {
    const state = act(three(), disconnect('p1'), ctx(0));
    const back = act(state, reconnect('p1'), ctx(8_000));
    expect(turnOf(back)).toMatchObject({ currentId: 'p1', deadline: 8_000 + 30_000 });
  });
});

describe('poucos jogadores (RU-23)', () => {
  it('com menos de 2 conectados, pausa e continua a mesma mão quando alguém volta', () => {
    const paused = act(two(), disconnect('p2'));
    expect(paused.phase).toMatchObject({ kind: 'waitingForPlayers' });

    const resumed = act(paused, reconnect('p2'), ctx(1_000));
    expect(turnOf(resumed)).toMatchObject({ currentId: 'p1', deadline: 31_000 });
    expect(handIds(resumed, 'p1')).toEqual(['pink-7-a', 'cyan-3-a']);
    expect(countCards(resumed)).toBe(UNO_DECK_SIZE);
  });

  it('quem entra durante a pausa não destrava a mão: ele espera a próxima', () => {
    const paused = act(two(), disconnect('p2'));
    const joined = act(paused, { type: 'addPlayer', playerId: 'p3', name: 'Novato' });
    expect(joined.phase.kind).toBe('waitingForPlayers');
  });
});

describe('saída definitiva', () => {
  it('se era a vez dele, ela passa ao próximo; as cartas vão para baixo do descarte', () => {
    const state = act(three(), { type: 'removePlayer', playerId: 'p1' });
    expect(state.players.map((p) => p.id)).toEqual(['p2', 'p3']);
    expect(turnOf(state).currentId).toBe('p2');
    expect(topId(state)).toBe('pink-5-a');
    expect(countCards(state)).toBe(UNO_DECK_SIZE);
  });

  it('se sobra um só jogador na mão, a mão acaba e a partida espera', () => {
    const state = act(two(), { type: 'removePlayer', playerId: 'p2' });
    expect(state.phase).toEqual({ kind: 'waitingForPlayers', paused: null });
    expect(countCards(state)).toBe(0);
  });

  it('se sobra um na mão mas há quem esperava, começa uma mão nova', () => {
    const withGuest = act(two(), { type: 'addPlayer', playerId: 'p3', name: 'Novato' });
    const state = act(withGuest, { type: 'removePlayer', playerId: 'p2' });
    expect(state.handNumber).toBe(2);
    expect(handIds(state, 'p1')).toHaveLength(UNO_HAND_SIZE);
    expect(handIds(state, 'p3')).toHaveLength(UNO_HAND_SIZE);
  });

  it('recusa jogador desconhecido', () => {
    expectError(three(), { type: 'removePlayer', playerId: 'x' }, 'player-not-found');
    expectError(three(), reconnect('x'), 'player-not-found');
  });
});
