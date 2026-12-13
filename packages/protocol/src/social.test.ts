import { describe, expect, it, vi } from 'vitest';
import { CHAT_RATE_LIMIT, createRateLimiter } from './rate-limit';
import {
  CHAT_HISTORY_SIZE,
  FORWARD_AIM,
  MAX_CHAT_LENGTH,
  appendChat,
  normalizeChatText,
  type ChatMessage,
} from './schemas/social';
import { createSocialFeed, createSocialLimits } from './social';

const message = (id: number): ChatMessage => ({
  id,
  playerId: 'p1',
  name: 'Ana',
  text: `msg ${id}`,
  sentAt: id,
});

describe('texto do chat', () => {
  it('junta espaços e quebras de linha e tira as pontas', () => {
    expect(normalizeChatText('  oi\n\n  tudo\tbem?  ')).toBe('oi tudo bem?');
  });

  it('troca caracteres de controle por espaço', () => {
    expect(normalizeChatText('a\u0000b\u007fc')).toBe('a b c');
  });

  it('corta no tamanho máximo', () => {
    expect(normalizeChatText('x'.repeat(500))).toHaveLength(MAX_CHAT_LENGTH);
  });

  it('não parte um emoji ao meio no corte', () => {
    const text = normalizeChatText(`${'x'.repeat(MAX_CHAT_LENGTH - 1)}😀😀`);
    expect(text).toBe('x'.repeat(MAX_CHAT_LENGTH - 1));
    expect(normalizeChatText(`${'x'.repeat(MAX_CHAT_LENGTH - 2)}😀😀`)).toMatch(/😀$/u);
  });

  it('só espaços vira texto vazio', () => {
    expect(normalizeChatText(' \n ')).toBe('');
  });
});

describe('histórico do chat', () => {
  it('guarda só as últimas mensagens', () => {
    let log: readonly ChatMessage[] = [];
    for (let id = 0; id < CHAT_HISTORY_SIZE + 5; id += 1) log = appendChat(log, message(id));
    expect(log).toHaveLength(CHAT_HISTORY_SIZE);
    expect(log[0]?.id).toBe(5);
  });

  it('avisa quem acompanha o chat e quem acompanha os emotes', () => {
    const feed = createSocialFeed();
    const onChat = vi.fn();
    const onEmote = vi.fn();
    feed.subscribeChat(onChat);
    const stop = feed.onEmote(onEmote);

    feed.addChat(message(1));
    feed.replaceChat([message(7)]);
    feed.emitEmote({ playerId: 'p1', emote: 'wave', aim: FORWARD_AIM });
    stop();
    feed.emitEmote({ playerId: 'p1', emote: 'wave', aim: FORWARD_AIM });

    expect(onChat).toHaveBeenCalledTimes(2);
    expect(feed.getChat()).toEqual([message(7)]);
    expect(onEmote).toHaveBeenCalledTimes(1);
  });
});

describe('limite de frequência', () => {
  it('libera uma rajada e depois segura até as fichas voltarem', () => {
    let time = 0;
    const limiter = createRateLimiter(CHAT_RATE_LIMIT, () => time);
    for (let i = 0; i < CHAT_RATE_LIMIT.capacity; i += 1) expect(limiter.allow('a')).toBe(true);
    expect(limiter.allow('a')).toBe(false);
    expect(limiter.allow('b')).toBe(true); // cada remetente tem o seu balde
    time += 1000 / CHAT_RATE_LIMIT.refillPerSecond;
    expect(limiter.allow('a')).toBe(true);
  });

  it('texto vazio não gasta ficha do chat', () => {
    const limits = createSocialLimits(() => 0);
    for (let i = 0; i < 10; i += 1)
      expect(limits.checkChat('a', '   ')).toEqual({ ok: false, reason: 'empty' });
    expect(limits.checkChat('a', ' oi ')).toEqual({ ok: true, text: 'oi' });
  });

  it('emote rápido demais é segurado', () => {
    const limits = createSocialLimits(() => 0);
    const results = Array.from({ length: 6 }, () => limits.allowEmote('a'));
    expect(results.filter(Boolean).length).toBeLessThan(results.length);
  });
});
