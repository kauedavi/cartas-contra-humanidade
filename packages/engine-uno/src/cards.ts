/** As quatro cores do SUN (decisão U0). Cada uma tem um ícone próprio na carta, para daltônicos. */
export const UNO_COLORS = ['cyan', 'pink', 'yellow', 'purple'] as const;
export type UnoColor = (typeof UNO_COLORS)[number];

/**
 * Id único de cada cópia física (ex.: `pink-7-b`, `eclipse-reflect-pink`), porque o baralho tem
 * cartas repetidas.
 */
export type UnoCardId = string;

/**
 * Pacotes de cartas especiais (seção 2.7 do plano), que o anfitrião soma ao baralho base:
 * - `eclipse`: estratégia (defesa, roubo e ataque com alvo);
 * - `supernova`: exagero (compras enormes e efeitos em todos);
 * - `orbit`: efeitos que ficam na mesa por várias vezes (Órbita).
 */
export const UNO_PACKS = ['eclipse', 'supernova', 'orbit'] as const;
export type UnoPackId = (typeof UNO_PACKS)[number];

/** Cartas coloridas com efeito do baralho base: Pular, Inverter e +2. */
export const UNO_BASE_ACTION_KINDS = ['skip', 'reverse', 'drawTwo'] as const;

/** Cartas coloridas de cada pacote: uma cópia por cor (4 de cada). */
export const UNO_PACK_ACTION_KINDS = {
  eclipse: ['reflect', 'deflect', 'heist', 'gift', 'telescope', 'crosshair', 'echo'],
  supernova: ['drawSix', 'freeze', 'solarFlare', 'duel', 'openHand'],
  orbit: ['satellite', 'gravity', 'fullMoon', 'constellation'],
} as const satisfies Readonly<Record<UnoPackId, readonly string[]>>;

/** Todas as cartas coloridas com efeito (base e pacotes). */
export const UNO_ACTION_KINDS = [
  ...UNO_BASE_ACTION_KINDS,
  ...UNO_PACK_ACTION_KINDS.eclipse,
  ...UNO_PACK_ACTION_KINDS.supernova,
  ...UNO_PACK_ACTION_KINDS.orbit,
] as const;
export type UnoActionKind = (typeof UNO_ACTION_KINDS)[number];

/**
 * Cartas sem cor do baralho base: Coringa, Coringa +4 e Troca de Deck (quem joga troca a mão
 * inteira com outro jogador, à escolha dele).
 */
export const UNO_BASE_WILD_KINDS = ['wild', 'wildDrawFour', 'deckSwap'] as const;

/** Cartas sem cor de cada pacote: funcionam como coringa (quem joga escolhe a cor). */
export const UNO_PACK_WILD_KINDS = {
  eclipse: ['nullify', 'colorLock'],
  supernova: ['drawTen', 'meteorShower', 'doubler', 'blackHole', 'solarTax'],
  orbit: ['orbitalShield', 'risingSun', 'comet', 'solarBlackout'],
} as const satisfies Readonly<Record<UnoPackId, readonly string[]>>;

/** Todas as cartas sem cor (base e pacotes). */
export const UNO_WILD_KINDS = [
  ...UNO_BASE_WILD_KINDS,
  ...UNO_PACK_WILD_KINDS.eclipse,
  ...UNO_PACK_WILD_KINDS.supernova,
  ...UNO_PACK_WILD_KINDS.orbit,
] as const;
export type UnoWildKind = (typeof UNO_WILD_KINDS)[number];

export interface UnoNumberCard {
  readonly id: UnoCardId;
  readonly kind: 'number';
  readonly color: UnoColor;
  /** De 0 a 9. */
  readonly value: number;
}

export interface UnoActionCard {
  readonly id: UnoCardId;
  readonly kind: UnoActionKind;
  readonly color: UnoColor;
}

export interface UnoWildCard {
  readonly id: UnoCardId;
  readonly kind: UnoWildKind;
}

export type UnoCard = UnoNumberCard | UnoActionCard | UnoWildCard;
export type UnoCardKind = UnoCard['kind'];

export const MAX_CARD_VALUE = 9;

/** Pontos de Pular, Inverter e +2 na contagem do fim da mão (RU-12). */
export const ACTION_CARD_POINTS = 20;
/** Pontos de cada coringa na contagem do fim da mão (RU-12). */
export const WILD_CARD_POINTS = 50;

/** Cartas que o Coringa +4 manda comprar. */
export const DRAW_FOUR_AMOUNT = 4;
/** RUC-4: o 7 troca de mão com alguém e o 0 passa todas as mãos adiante. */
export const SWAP_HANDS_VALUE = 7;
export const ROTATE_HANDS_VALUE = 0;

/**
 * Pontos de cada carta especial (RU-12 e as tabelas da seção 2.7): cartas fortes valem mais,
 * então guardá-las na mão também é um risco.
 */
const KIND_POINTS: Readonly<Record<UnoActionKind | UnoWildKind, number>> = {
  skip: ACTION_CARD_POINTS,
  reverse: ACTION_CARD_POINTS,
  drawTwo: ACTION_CARD_POINTS,
  wild: WILD_CARD_POINTS,
  wildDrawFour: WILD_CARD_POINTS,
  deckSwap: WILD_CARD_POINTS,
  // Eclipse
  reflect: 20,
  deflect: 20,
  heist: 20,
  gift: 20,
  telescope: 20,
  crosshair: 20,
  echo: 20,
  nullify: 50,
  colorLock: 50,
  // Supernova
  drawSix: 30,
  freeze: 30,
  solarFlare: 30,
  duel: 20,
  openHand: 20,
  drawTen: 80,
  meteorShower: 50,
  doubler: 50,
  blackHole: 50,
  solarTax: 50,
  // Órbita
  satellite: 20,
  gravity: 20,
  fullMoon: 20,
  constellation: 20,
  orbitalShield: 50,
  risingSun: 50,
  comet: 50,
  solarBlackout: 50,
};

/** Quantas cartas cada carta de compra manda comprar: a escada +2 < +4 < +6 < +10. */
const DRAW_AMOUNTS: Partial<Readonly<Record<UnoCardKind, number>>> = {
  drawTwo: 2,
  wildDrawFour: DRAW_FOUR_AMOUNT,
  drawSix: 6,
  drawTen: 10,
};

const WILD_KIND_SET: ReadonlySet<string> = new Set(UNO_WILD_KINDS);

const PACK_OF_KIND: ReadonlyMap<string, UnoPackId> = new Map(
  UNO_PACKS.flatMap((pack) =>
    [...UNO_PACK_ACTION_KINDS[pack], ...UNO_PACK_WILD_KINDS[pack]].map(
      (kind) => [kind, pack] as const,
    ),
  ),
);

/** Carta sem cor (coringas, Troca de Deck e as sem cor dos pacotes): quem joga escolhe a cor. */
export function isWild(card: UnoCard): card is UnoWildCard {
  return WILD_KIND_SET.has(card.kind);
}

/** O pacote do tipo de carta, ou `null` se ele é do baralho base. */
export function packOf(kind: UnoCardKind): UnoPackId | null {
  return PACK_OF_KIND.get(kind) ?? null;
}

/**
 * As duas cartas têm a mesma face (mesmo tipo, cor e número), mesmo sendo cópias diferentes
 * do baralho (ex.: `pink-7-a` e `pink-7-b`)?
 */
export function isSameFace(card: UnoCard, other: UnoCard): boolean {
  if (card.kind !== other.kind) return false;
  if (isWild(card) || isWild(other)) return true;
  if (card.color !== other.color) return false;
  return card.kind !== 'number' || (other.kind === 'number' && other.value === card.value);
}

/** Quanto a carta vale na contagem do fim da mão (RU-12). */
export function cardPoints(card: UnoCard): number {
  return card.kind === 'number' ? card.value : KIND_POINTS[card.kind];
}

/** Quantas cartas um efeito desse tipo manda comprar (+2, +4, +6 e +10); 0 nos outros. */
export function drawAmountOf(kind: UnoCardKind | null): number {
  return kind === null ? 0 : (DRAW_AMOUNTS[kind] ?? 0);
}

/** Quantas cartas a carta faz o próximo comprar (+2, +4, +6 e +10); 0 nas outras. */
export function drawAmount(card: UnoCard): number {
  return drawAmountOf(card.kind);
}
