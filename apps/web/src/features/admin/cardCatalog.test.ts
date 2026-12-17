import type { Deck } from '@cah/engine';
import { UNO_BASE_WILD_KINDS, UNO_COLORS, UNO_WILD_KINDS } from '@cah/engine-uno';
import { describe, expect, it } from 'vitest';
import { buildCahCatalog, normalizeSearch, searchCards, sunFaces } from './cardCatalog';

const DECK: Deck = {
  id: 'teste',
  name: 'Pacote Teste',
  language: 'pt-BR',
  black: [
    { id: 'b1', text: 'Qual é o segredo do coração? ___.', pick: 1 },
    { id: 'b2', text: '___ e ___: a dupla do ano.', pick: 2 },
  ],
  white: [
    { id: 'w1', text: 'Um coração partido.' },
    { id: 'w2', text: 'Pão de queijo.' },
    { id: 'w3', text: 'Queijo coalho no espeto.' },
  ],
};

const catalog = buildCahCatalog([DECK]);

describe('catálogo de cartas do CAH', () => {
  it('lista brancas e pretas, com o pacote e quantas respostas a preta pede', () => {
    expect(catalog).toHaveLength(5);
    expect(catalog.find((c) => c.id === 'b2')).toMatchObject({
      color: 'black',
      pick: 2,
      deckName: 'Pacote Teste',
    });
  });

  it('busca sem ligar para acentos nem maiúsculas', () => {
    expect(normalizeSearch('  CoRAÇÃO ')).toBe('coracao');
    const result = searchCards(catalog, 'coracao', 'white', 10);
    expect(result.cards.map((c) => c.id)).toEqual(['w1']);
  });

  it('busca por várias palavras em qualquer ordem e separa por cor', () => {
    expect(searchCards(catalog, 'espeto queijo', 'white', 10).cards.map((c) => c.id)).toEqual([
      'w3',
    ]);
    expect(searchCards(catalog, 'coração', 'black', 10).cards.map((c) => c.id)).toEqual(['b1']);
  });

  it('busca vazia lista tudo da cor, limitado, mas conta o total', () => {
    const result = searchCards(catalog, '', 'white', 2);
    expect(result.cards).toHaveLength(2);
    expect(result.total).toBe(3);
  });

  it('acha pelo nome do pacote', () => {
    expect(searchCards(catalog, 'pacote teste', 'black', 10).total).toBe(2);
  });
});

describe('faces do SUN', () => {
  it('tem uma carta de cada face: 13 por cor e os coringas', () => {
    const faces = sunFaces();
    expect(faces).toHaveLength(UNO_COLORS.length * 13 + UNO_BASE_WILD_KINDS.length);
    expect(new Set(faces.map((card) => card.id)).size).toBe(faces.length);
  });

  it('com os pacotes ligados, as cartas deles também aparecem (uma de cada face)', () => {
    const all = { eclipse: true, supernova: true, orbit: true };
    const faces = sunFaces(all);
    // 16 cartas coloridas dos pacotes em cada cor e 11 coringas novos.
    const baseFaces = UNO_COLORS.length * 13 + UNO_BASE_WILD_KINDS.length;
    expect(faces).toHaveLength(
      baseFaces + 16 * UNO_COLORS.length + UNO_WILD_KINDS.length - UNO_BASE_WILD_KINDS.length,
    );
    expect(faces.some((card) => card.kind === 'blackHole')).toBe(true);
  });
});
