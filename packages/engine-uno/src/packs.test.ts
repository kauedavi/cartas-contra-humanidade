import { describe, expect, it } from 'vitest';
import { UNO_COLORS, isWild, packOf } from './cards';
import {
  NO_PACKS,
  UNO_DECK_SIZE,
  UNO_MAX_DECK_SIZE,
  createUnoDeck,
  hasAnyPack,
  packSize,
  unoDeckSize,
} from './packs';
import { ALL_PACKS } from './testing/fixtures';

describe('pacotes de cartas (seção 2.7)', () => {
  it('cada pacote soma o número de cartas da proposta', () => {
    expect(packSize('eclipse')).toBe(32);
    expect(packSize('supernova')).toBe(29);
    expect(packSize('orbit')).toBe(23);
  });

  it('com os três pacotes, o baralho tem 194 cartas com ids únicos', () => {
    const deck = createUnoDeck(ALL_PACKS);
    expect(deck).toHaveLength(194);
    expect(UNO_MAX_DECK_SIZE).toBe(194);
    expect(new Set(deck.map((c) => c.id)).size).toBe(194);
  });

  it('soma só os pacotes ligados, depois do baralho base', () => {
    const packs = { ...NO_PACKS, supernova: true };
    const deck = createUnoDeck(packs);
    expect(deck).toHaveLength(UNO_DECK_SIZE + 29);
    expect(unoDeckSize(packs)).toBe(deck.length);
    expect(deck.slice(0, UNO_DECK_SIZE)).toEqual(createUnoDeck());
    expect(deck.slice(UNO_DECK_SIZE).every((c) => packOf(c.kind) === 'supernova')).toBe(true);
    expect(unoDeckSize(NO_PACKS)).toBe(UNO_DECK_SIZE);
  });

  it('as coloridas têm uma cópia por cor, com o id do pacote, do tipo e da cor', () => {
    const reflects = createUnoDeck(ALL_PACKS).filter((c) => c.kind === 'reflect');
    expect(reflects.map((c) => c.id)).toEqual(
      UNO_COLORS.map((color) => `eclipse-reflect-${color}`),
    );
  });

  it('as sem cor têm duas cópias; o Buraco Negro e o Cometa, uma só', () => {
    const deck = createUnoDeck(ALL_PACKS);
    const count = (kind: string) => deck.filter((c) => c.kind === kind).length;
    expect(count('nullify')).toBe(2);
    expect(count('drawTen')).toBe(2);
    expect(count('orbitalShield')).toBe(2);
    expect(count('blackHole')).toBe(1);
    expect(count('comet')).toBe(1);
    expect(deck.filter((c) => packOf(c.kind) !== null && isWild(c))).toHaveLength(4 + 9 + 7);
  });

  it('sabe se algum pacote está ligado', () => {
    expect(hasAnyPack(NO_PACKS)).toBe(false);
    expect(hasAnyPack({ ...NO_PACKS, orbit: true })).toBe(true);
  });
});
