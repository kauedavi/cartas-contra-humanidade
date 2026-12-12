import { DEFAULT_SKIN } from '@cah/customization';
import { describe, expect, it } from 'vitest';
import { SEAT_COLORS, playerSkin } from './playerSkin';

describe('skin de cada jogador', () => {
  it('usa a skin que o jogador enviou', () => {
    const pirate = { ...DEFAULT_SKIN, hat: 'pirate' as const };
    expect(playerSkin({ ana: pirate }, 'ana', 0)).toBe(pirate);
  });

  it('sem skin, usa a padrão na cor do lugar (cores diferentes para cada um)', () => {
    const colors = [0, 1, 2].map((seat) => playerSkin({}, `p${seat}`, seat).bodyColor);
    expect(colors).toEqual(SEAT_COLORS.slice(0, 3));
    expect(playerSkin({}, 'p', SEAT_COLORS.length).bodyColor).toBe(SEAT_COLORS[0]);
  });
});
