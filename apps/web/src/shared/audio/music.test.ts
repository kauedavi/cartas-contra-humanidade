import { describe, expect, it } from 'vitest';
import { BEATS_PER_BAR, barNotes, chordOf } from './music';

describe('música ambiente', () => {
  it('a partitura é sempre a mesma para o mesmo compasso', () => {
    expect(barNotes(13)).toEqual(barNotes(13));
  });

  it('a sequência de acordes se repete a cada 4 compassos', () => {
    expect(chordOf(1)).toEqual(chordOf(5));
    expect(chordOf(0)).not.toEqual(chordOf(1));
  });

  it('o baixo toca a tônica do acorde, duas oitavas abaixo', () => {
    const bass = barNotes(2).find((note) => note.instrument === 'bass');
    expect(bass?.note).toBe((chordOf(2)[0] ?? 0) - 24);
  });

  it('nenhuma nota cai fora do compasso', () => {
    for (let bar = 0; bar < 16; bar += 1) {
      for (const note of barNotes(bar)) {
        expect(note.beat).toBeGreaterThanOrEqual(0);
        expect(note.beat).toBeLessThan(BEATS_PER_BAR);
      }
    }
  });

  it('a melodia varia de um compasso para outro', () => {
    const melody = (bar: number) =>
      barNotes(bar)
        .filter((note) => note.instrument === 'pluck')
        .map((note) => `${note.beat}:${note.note}`)
        .join();
    const variations = new Set(Array.from({ length: 8 }, (_, bar) => melody(bar)));
    expect(variations.size).toBeGreaterThan(4);
  });
});
