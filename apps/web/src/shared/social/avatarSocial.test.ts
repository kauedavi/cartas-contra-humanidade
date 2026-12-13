import { describe, expect, it } from 'vitest';
import { expressionWith, handEmoteOf } from './avatarSocial';

describe('emote no boneco', () => {
  it('emote de mão vira gesto; emote de rosto não', () => {
    expect(handEmoteOf({ key: 3, emote: 'clap' })).toEqual({ key: 3, id: 'clap' });
    expect(handEmoteOf({ key: 4, emote: 'face-laugh' })).toBeNull();
    expect(handEmoteOf(undefined)).toBeNull();
  });

  it('a cara do emote vale mais que a expressão automática', () => {
    expect(expressionWith({ key: 1, emote: 'face-dead' }, 'bored')).toBe('dead');
    expect(expressionWith({ key: 1, emote: 'middle-finger' }, 'bored')).toBe('angry');
    expect(expressionWith(undefined, 'bored')).toBe('bored');
  });
});
