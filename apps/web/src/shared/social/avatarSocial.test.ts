import { FORWARD_AIM } from '@cah/protocol';
import { describe, expect, it } from 'vitest';
import { expressionWith, handEmoteOf } from './avatarSocial';

describe('emote no boneco', () => {
  it('emote de mão vira gesto; emote de rosto não', () => {
    const aim = { yaw: 0.7, pitch: 0.1 };
    expect(handEmoteOf({ key: 3, emote: 'clap', aim })).toEqual({ key: 3, id: 'clap', aim });
    expect(handEmoteOf({ key: 4, emote: 'face-laugh', aim })).toBeNull();
    expect(handEmoteOf(undefined)).toBeNull();
  });

  it('a cara do emote vale mais que a expressão automática', () => {
    expect(expressionWith({ key: 1, emote: 'face-dead', aim: FORWARD_AIM }, 'bored')).toBe('dead');
    expect(expressionWith({ key: 1, emote: 'middle-finger', aim: FORWARD_AIM }, 'bored')).toBe(
      'angry',
    );
    expect(expressionWith(undefined, 'bored')).toBe('bored');
  });
});
