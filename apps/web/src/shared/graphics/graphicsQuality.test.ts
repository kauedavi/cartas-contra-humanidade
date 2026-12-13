import { describe, expect, it } from 'vitest';
import {
  GRAPHICS_QUALITIES,
  graphicsProfile,
  parseGraphicsQuality,
  suggestedQuality,
} from './graphicsQuality';

describe('parseGraphicsQuality', () => {
  it('aceita os três níveis', () => {
    for (const quality of GRAPHICS_QUALITIES) expect(parseGraphicsQuality(quality)).toBe(quality);
  });

  it('rejeita valores estranhos', () => {
    for (const value of [null, undefined, '', 'ultra', 'HIGH', 2, {}]) {
      expect(parseGraphicsQuality(value)).toBeNull();
    }
  });
});

describe('suggestedQuality', () => {
  it('sugere média quando o navegador não informa nada', () => {
    expect(suggestedQuality({})).toBe('medium');
  });

  it('sugere baixa em PC com poucos núcleos ou pouca memória', () => {
    expect(suggestedQuality({ cores: 2 })).toBe('low');
    expect(suggestedQuality({ cores: 12, memoryGb: 4 })).toBe('low');
  });

  it('nunca sugere a alta, mesmo num PC forte', () => {
    expect(suggestedQuality({ cores: 32, memoryGb: 8 })).toBe('medium');
  });
});

describe('graphicsProfile', () => {
  it('liga mais coisas a cada nível', () => {
    const [low, medium, high] = GRAPHICS_QUALITIES.map(graphicsProfile);
    expect(low!.shadowMapSize).toBeNull();
    expect(medium!.shadowMapSize).not.toBeNull();
    expect(high!.shadowMapSize).toBeGreaterThan(medium!.shadowMapSize!);
    expect(low!.maxDpr).toBeLessThan(medium!.maxDpr);
    expect(medium!.maxDpr).toBeLessThan(high!.maxDpr);
    expect(low!.hasAccentLights).toBe(false);
    expect(high!.hasMoonlight).toBe(true);
  });
});
