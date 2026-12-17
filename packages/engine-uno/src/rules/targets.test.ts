import { describe, expect, it } from 'vitest';
import type { UnoCardKind } from '../cards';
import { DEFAULT_UNO_SETTINGS } from '../settings';
import { card } from '../testing/fixtures';
import { canPlayTogether } from './chain';
import { playEffectKinds } from './echo';
import { canBeTarget, targetNeedOf } from './targets';

const players = [
  { id: 'p1', status: 'active', connected: true },
  { id: 'p2', status: 'active', connected: false },
  { id: 'p3', status: 'waiting', connected: true },
  { id: 'p4', status: 'active', connected: true },
] as const;

describe('alvos (seção 2.7.1)', () => {
  it('só jogadores da mão, nunca quem joga; cartas de pacote exigem o alvo conectado', () => {
    const targets = (need: 'swap' | 'pack') =>
      players.filter((p) => canBeTarget(players, need, 'p1', p.id)).map((p) => p.id);
    expect(targets('swap')).toEqual(['p2', 'p4']);
    expect(targets('pack')).toEqual(['p4']);
  });

  it('o alvo vem do efeito: carta de pacote com alvo, Eco que repete um alvo ou troca de mãos', () => {
    const rules = { ...DEFAULT_UNO_SETTINGS.houseRules, sevenZero: true };
    const need = (id: string, topEffect: UnoCardKind | null = null) => {
      const cards = [card(id)];
      return targetNeedOf(rules, cards, playEffectKinds(cards, topEffect));
    };
    expect(need('eclipse-heist-pink')).toBe('pack');
    expect(need('eclipse-echo-pink', 'freeze')).toBe('pack');
    expect(need('eclipse-echo-pink', 'skip')).toBe('none');
    expect(need('pink-7-a')).toBe('swap');
    expect(need('pink-3-a')).toBe('none');
  });
});

describe('cartas que vão juntas (seção 2.7.5)', () => {
  it('efeitos do baralho base e de compra vão juntos; alvos e efeitos de mesa, não', () => {
    const together = (ids: string[], topEffect: UnoCardKind | null = null) =>
      canPlayTogether(ids.map(card), topEffect);
    expect(together(['eclipse-heist-pink'])).toBe(true);
    expect(together(['pink-skip-a', 'cyan-skip-a'])).toBe(true);
    expect(together(['supernova-drawSix-pink', 'supernova-drawTen-a'])).toBe(true);
    expect(together(['pink-skip-a', 'eclipse-echo-pink'])).toBe(true);
    expect(together(['eclipse-heist-pink', 'pink-3-a'])).toBe(false);
    expect(together(['orbit-gravity-pink', 'pink-3-a'])).toBe(false);
    expect(together(['eclipse-echo-pink', 'pink-3-a'], 'freeze')).toBe(false);
  });
});
