import { HAND_EMOTE_MS } from '@cah/customization';
import { FORWARD_AIM, createSocialFeed, type ChatMessage, type SocialFeed } from '@cah/protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bubbleDurationMs, createSocialActivity } from './socialActivity';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const message = (id: number, playerId: string, text = `msg ${id}`): ChatMessage => ({
  id,
  playerId,
  name: playerId,
  text,
  sentAt: 0,
});

function setup(feed: SocialFeed = createSocialFeed()) {
  const activity = createSocialActivity(feed);
  const listener = vi.fn();
  const stop = activity.subscribe(listener);
  return { feed, activity, listener, stop };
}

describe('atividade social dos bonecos', () => {
  it('o emote fica ativo até o tempo dele acabar', () => {
    const { feed, activity } = setup();
    feed.emitEmote({ playerId: 'ana', emote: 'clap', aim: FORWARD_AIM });
    expect(activity.getSnapshot().emotes.ana?.emote).toBe('clap');

    vi.advanceTimersByTime(HAND_EMOTE_MS);
    expect(activity.getSnapshot().emotes).toEqual({});
  });

  it('um emote novo do mesmo jogador troca a chave e não é apagado pelo anterior', () => {
    const { feed, activity } = setup();
    feed.emitEmote({ playerId: 'ana', emote: 'wave', aim: FORWARD_AIM });
    const first = activity.getSnapshot().emotes.ana?.key;
    vi.advanceTimersByTime(HAND_EMOTE_MS - 100);
    feed.emitEmote({ playerId: 'ana', emote: 'wave', aim: FORWARD_AIM });
    vi.advanceTimersByTime(200); // o tempo do primeiro acabou
    expect(activity.getSnapshot().emotes.ana?.key).not.toBe(first);
  });

  it('mensagem nova vira balão acima do autor e some depois', () => {
    const { feed, activity } = setup();
    feed.addChat(message(1, 'bia', 'kkkk'));
    expect(activity.getSnapshot().bubbles.bia).toEqual({ key: 1, text: 'kkkk' });

    vi.advanceTimersByTime(bubbleDurationMs('kkkk'));
    expect(activity.getSnapshot().bubbles).toEqual({});
  });

  it('o histórico recebido ao reconectar não vira balão', () => {
    const feed = createSocialFeed();
    feed.addChat(message(1, 'ana'));
    const { activity } = setup(feed);
    feed.replaceChat([message(1, 'ana')]);
    expect(activity.getSnapshot().bubbles).toEqual({});
    feed.replaceChat([message(1, 'ana'), message(2, 'bia')]);
    expect(Object.keys(activity.getSnapshot().bubbles)).toEqual(['bia']);
  });

  it('textos longos ficam mais tempo, até um limite', () => {
    expect(bubbleDurationMs('a'.repeat(100))).toBeGreaterThan(bubbleDurationMs('oi'));
    expect(bubbleDurationMs('a'.repeat(1000))).toBe(bubbleDurationMs('a'.repeat(2000)));
  });

  it('para de escutar a sessão quando ninguém mais acompanha', () => {
    const { feed, activity, listener, stop } = setup();
    stop();
    feed.emitEmote({ playerId: 'ana', emote: 'clap', aim: FORWARD_AIM });
    expect(listener).not.toHaveBeenCalled();
    expect(activity.getSnapshot().emotes).toEqual({});
  });
});
