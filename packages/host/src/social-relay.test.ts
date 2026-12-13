import {
  CHAT_RATE_LIMIT,
  FORWARD_AIM,
  EMOTE_RATE_LIMIT,
  PROTOCOL_VERSION,
  type EmoteEvent,
} from '@cah/protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ROOM, identityFor, setupRoom } from './testing/setup';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/** Mira bem para a esquerda e um pouco para cima. */
const AIM_LEFT = { yaw: 1.2, pitch: 0.3 };

const textsOf = (chat: readonly { text: string }[]) => chat.map((message) => message.text);

describe('chat', () => {
  it('a mensagem chega a todos, inclusive ao autor, com nome e texto limpo', () => {
    const { host, join } = setupRoom();
    const ana = join(identityFor('Ana'));
    const bia = join(identityFor('Bia'));

    expect(ana.session.sendChat('  oi\n gente  ')).toBe('sent');

    for (const chat of [host.getChat(), ana.session.getChat(), bia.session.getChat()]) {
      expect(chat).toEqual([
        expect.objectContaining({ playerId: 'id-Ana', name: 'Ana', text: 'oi gente' }),
      ]);
    }
  });

  it('o anfitrião também conversa', () => {
    const { host, join } = setupRoom();
    const ana = join(identityFor('Ana'));
    host.sendChat('bem-vindos');
    expect(textsOf(ana.session.getChat())).toEqual(['bem-vindos']);
  });

  it('avisa a interface a cada mensagem nova', () => {
    const { host, join } = setupRoom();
    const ana = join(identityFor('Ana'));
    const listener = vi.fn();
    ana.session.subscribeChat(listener);
    host.sendChat('olá');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('quem chega depois (ou reconecta) recebe as últimas mensagens, sem repetir', () => {
    const { host, join } = setupRoom();
    const ana = join(identityFor('Ana'));
    host.sendChat('primeira');
    ana.session.sendChat('segunda');

    const bia = join(identityFor('Bia'));
    expect(textsOf(bia.session.getChat())).toEqual(['primeira', 'segunda']);

    ana.transport.simulateDrop();
    host.sendChat('enquanto a Ana estava fora');
    ana.transport.simulateReconnect();
    expect(textsOf(ana.session.getChat())).toEqual([
      'primeira',
      'segunda',
      'enquanto a Ana estava fora',
    ]);
  });

  it('mensagem vazia não é enviada', () => {
    const { host, join } = setupRoom();
    const ana = join(identityFor('Ana'));
    expect(ana.session.sendChat('   ')).toBe('empty');
    expect(host.getChat()).toEqual([]);
  });

  it('limita a frequência (RE-06) e libera depois de um tempo', () => {
    const { host, join } = setupRoom();
    const ana = join(identityFor('Ana'));
    const results = Array.from({ length: CHAT_RATE_LIMIT.capacity + 1 }, (_, i) =>
      ana.session.sendChat(`msg ${i}`),
    );
    expect(results.at(-1)).toBe('too-fast');
    expect(host.getChat()).toHaveLength(CHAT_RATE_LIMIT.capacity);

    vi.advanceTimersByTime(1000 / CHAT_RATE_LIMIT.refillPerSecond);
    expect(ana.session.sendChat('voltei')).toBe('sent');
  });

  it('o anfitrião segura spam mesmo de um cliente adulterado', () => {
    const { host, network } = setupRoom();
    const raw = network.connect(ROOM);
    raw.send({ v: PROTOCOL_VERSION, type: 'hello', identity: identityFor('Hacker') });
    for (let i = 0; i < 20; i += 1) raw.send({ v: PROTOCOL_VERSION, type: 'chat', text: 'spam' });
    expect(host.getChat()).toHaveLength(CHAT_RATE_LIMIT.capacity);
  });

  it('ignora chat de quem não se identificou ou com texto inválido', () => {
    const { host, network } = setupRoom();
    const raw = network.connect(ROOM);
    raw.send({ v: PROTOCOL_VERSION, type: 'chat', text: 'sem hello' });
    raw.send({ v: PROTOCOL_VERSION, type: 'hello', identity: identityFor('Ana') });
    raw.send({ v: PROTOCOL_VERSION, type: 'chat', text: 'x'.repeat(5000) });
    raw.send({ v: PROTOCOL_VERSION, type: 'chat', text: ' \n ' });
    expect(host.getChat()).toEqual([]);
  });

  it('quem não está conectado não envia', () => {
    const { join } = setupRoom();
    const ana = join(identityFor('Ana'));
    ana.transport.simulateDrop();
    expect(ana.session.sendChat('alô?')).toBe('offline');
  });
});

describe('emotes', () => {
  it('o emote chega a todos, inclusive ao autor', () => {
    const { host, join } = setupRoom();
    const ana = join(identityFor('Ana'));
    const bia = join(identityFor('Bia'));
    const seen: EmoteEvent[][] = [[], [], []];
    host.onEmote((event) => seen[0]?.push(event));
    ana.session.onEmote((event) => seen[1]?.push(event));
    bia.session.onEmote((event) => seen[2]?.push(event));

    expect(ana.session.sendEmote('middle-finger', AIM_LEFT)).toBe('sent');
    host.sendEmote('face-laugh', FORWARD_AIM);

    const expected = [
      { playerId: 'id-Ana', emote: 'middle-finger', aim: AIM_LEFT },
      { playerId: 'host', emote: 'face-laugh', aim: FORWARD_AIM },
    ];
    expect(seen).toEqual([expected, expected, expected]);
  });

  it('limita a frequência dos emotes', () => {
    const { host, join } = setupRoom();
    const ana = join(identityFor('Ana'));
    const received = vi.fn();
    host.onEmote(received);
    const results = Array.from({ length: EMOTE_RATE_LIMIT.capacity + 1 }, () =>
      ana.session.sendEmote('clap', FORWARD_AIM),
    );
    expect(results.at(-1)).toBe('too-fast');
    expect(received).toHaveBeenCalledTimes(EMOTE_RATE_LIMIT.capacity);
  });

  it('ignora emote desconhecido', () => {
    const { host, network } = setupRoom();
    const received = vi.fn();
    host.onEmote(received);
    const raw = network.connect(ROOM);
    raw.send({ v: PROTOCOL_VERSION, type: 'hello', identity: identityFor('Ana') });
    raw.send({ v: PROTOCOL_VERSION, type: 'emote', emote: 'dancinha', aim: FORWARD_AIM });
    expect(received).not.toHaveBeenCalled();
  });
});
