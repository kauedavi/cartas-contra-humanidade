import { describe, expect, it } from 'vitest';
import { faceKey } from './faceKey';

describe('faceKey', () => {
  it('cópias iguais do baralho têm a mesma chave', () => {
    expect(faceKey({ kind: 'number', color: 'pink', value: 7 })).toBe('pink-7');
    expect(faceKey({ kind: 'skip', color: 'cyan' })).toBe('cyan-skip');
  });

  it('coringas não têm cor na chave', () => {
    expect(faceKey({ kind: 'wild' })).toBe('wild');
    expect(faceKey({ kind: 'wildDrawFour' })).toBe('wildDrawFour');
    expect(faceKey({ kind: 'deckSwap' })).toBe('deckSwap');
  });

  it('cartas dos pacotes: as coloridas com a cor, as sem cor só com o tipo', () => {
    expect(faceKey({ kind: 'satellite', color: 'purple' })).toBe('purple-satellite');
    expect(faceKey({ kind: 'blackHole' })).toBe('blackHole');
  });

  it('cartas diferentes têm chaves diferentes', () => {
    const keys = new Set([
      faceKey({ kind: 'number', color: 'pink', value: 6 }),
      faceKey({ kind: 'number', color: 'pink', value: 9 }),
      faceKey({ kind: 'number', color: 'yellow', value: 6 }),
      faceKey({ kind: 'drawTwo', color: 'pink' }),
      faceKey({ kind: 'reverse', color: 'pink' }),
    ]);
    expect(keys.size).toBe(5);
  });
});
