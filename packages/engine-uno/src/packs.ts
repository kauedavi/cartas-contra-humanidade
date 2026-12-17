import {
  MAX_CARD_VALUE,
  UNO_BASE_ACTION_KINDS,
  UNO_BASE_WILD_KINDS,
  UNO_COLORS,
  UNO_PACKS,
  UNO_PACK_ACTION_KINDS,
  UNO_PACK_WILD_KINDS,
  type UnoActionKind,
  type UnoCard,
  type UnoColor,
  type UnoNumberCard,
  type UnoPackId,
  type UnoWildKind,
} from './cards';

/** Quais pacotes de cartas (seção 2.7) entram no baralho: o anfitrião liga cada um no lobby. */
export type UnoPacks = Readonly<Record<UnoPackId, boolean>>;

/** Nenhum pacote: só o baralho base (o padrão). */
export const NO_PACKS: UnoPacks = { eclipse: false, supernova: false, orbit: false };

/** Cartas do baralho base (seção 2.1, mais as duas Troca de Deck). */
export const UNO_DECK_SIZE = 110;

/** Sufixos das cópias: 2 de cada carta colorida do baralho base (exceto o 0). */
const COLORED_COPIES = ['a', 'b'] as const;

/**
 * Cópias de cada carta sem cor. A Troca de Deck tem duas (trocar a mão inteira pode virar a
 * partida); o Buraco Negro e o Cometa, uma só: são as cartas mais raras do baralho.
 */
const WILD_COPIES: Readonly<Record<UnoWildKind, readonly string[]>> = {
  wild: ['a', 'b', 'c', 'd'],
  wildDrawFour: ['a', 'b', 'c', 'd'],
  deckSwap: ['a', 'b'],
  nullify: ['a', 'b'],
  colorLock: ['a', 'b'],
  drawTen: ['a', 'b'],
  meteorShower: ['a', 'b'],
  doubler: ['a', 'b'],
  blackHole: ['a'],
  solarTax: ['a', 'b'],
  orbitalShield: ['a', 'b'],
  risingSun: ['a', 'b'],
  comet: ['a'],
  solarBlackout: ['a', 'b'],
};

const numberCard = (color: UnoColor, value: number, copy: string): UnoNumberCard => ({
  id: `${color}-${value}-${copy}`,
  kind: 'number',
  color,
  value,
});

const ONE_TO_NINE = Array.from({ length: MAX_CARD_VALUE }, (_, i) => i + 1);

function baseColorSet(color: UnoColor): UnoCard[] {
  return [
    numberCard(color, 0, 'a'),
    ...ONE_TO_NINE.flatMap((value) => COLORED_COPIES.map((copy) => numberCard(color, value, copy))),
    ...UNO_BASE_ACTION_KINDS.flatMap((kind: UnoActionKind) =>
      COLORED_COPIES.map((copy) => ({ id: `${color}-${kind}-${copy}`, kind, color })),
    ),
  ];
}

const baseWilds = (): UnoCard[] =>
  UNO_BASE_WILD_KINDS.flatMap((kind: UnoWildKind) =>
    WILD_COPIES[kind].map((copy) => ({ id: `${kind}-${copy}`, kind })),
  );

/**
 * As cartas de um pacote: cada carta colorida tem uma cópia por cor (`eclipse-reflect-pink`) e
 * cada carta sem cor tem as cópias de `WILD_COPIES` (`supernova-blackHole-a`).
 */
function packCards(pack: UnoPackId): UnoCard[] {
  const colored = UNO_PACK_ACTION_KINDS[pack].flatMap((kind: UnoActionKind) =>
    UNO_COLORS.map((color) => ({ id: `${pack}-${kind}-${color}`, kind, color })),
  );
  const wilds = UNO_PACK_WILD_KINDS[pack].flatMap((kind: UnoWildKind) =>
    WILD_COPIES[kind].map((copy) => ({ id: `${pack}-${kind}-${copy}`, kind })),
  );
  return [...colored, ...wilds];
}

/**
 * O baralho da partida, sempre na mesma ordem: as 110 cartas base (seção 2.1) mais as dos
 * pacotes ligados (seção 2.7). É gerado em código: não há arquivo de dados nem licença de terceiros.
 */
export function createUnoDeck(packs: UnoPacks = NO_PACKS): readonly UnoCard[] {
  return [
    ...UNO_COLORS.flatMap(baseColorSet),
    ...baseWilds(),
    ...UNO_PACKS.filter((pack) => packs[pack]).flatMap(packCards),
  ];
}

const PACK_SIZES: Readonly<Record<UnoPackId, number>> = {
  eclipse: packCards('eclipse').length,
  supernova: packCards('supernova').length,
  orbit: packCards('orbit').length,
};

/** Quantas cartas cada pacote soma ao baralho (32, 29 e 23). */
export function packSize(pack: UnoPackId): number {
  return PACK_SIZES[pack];
}

/** Quantas cartas tem o baralho com esses pacotes. */
export function unoDeckSize(packs: UnoPacks): number {
  return UNO_PACKS.reduce((size, pack) => size + (packs[pack] ? packSize(pack) : 0), UNO_DECK_SIZE);
}

/** O maior baralho possível (com os três pacotes): 194 cartas. */
export const UNO_MAX_DECK_SIZE = unoDeckSize({ eclipse: true, supernova: true, orbit: true });

/** Algum pacote está ligado? */
export function hasAnyPack(packs: UnoPacks): boolean {
  return UNO_PACKS.some((pack) => packs[pack]);
}
