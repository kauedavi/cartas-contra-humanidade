import { describe, expect, it } from 'vitest';
import { EXPRESSIONS } from './catalog';
import { EMOTES, EMOTE_IDS, FACE_EMOTES, HAND_EMOTES, emoteById, isHandEmote } from './emotes';

describe('catálogo de emotes', () => {
  it('cada página da roda tem de 8 a 12 opções (RE-01)', () => {
    expect(HAND_EMOTES.length).toBeGreaterThanOrEqual(8);
    expect(HAND_EMOTES.length).toBeLessThanOrEqual(12);
    expect(FACE_EMOTES.length).toBeGreaterThanOrEqual(8);
    expect(FACE_EMOTES.length).toBeLessThanOrEqual(12);
  });

  it('os ids não se repetem', () => {
    expect(new Set(EMOTE_IDS).size).toBe(EMOTES.length);
  });

  it('toda expressão usada existe no catálogo', () => {
    const expressions = new Set<string>(EXPRESSIONS.map((item) => item.id));
    for (const emote of EMOTES) expect(expressions.has(emote.expression)).toBe(true);
  });

  it('separa emotes de mão e de rosto', () => {
    expect(isHandEmote('middle-finger')).toBe(true);
    expect(isHandEmote('face-laugh')).toBe(false);
    expect(emoteById('face-laugh').durationMs).toBeGreaterThan(0);
  });
});
