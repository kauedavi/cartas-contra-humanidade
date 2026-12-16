/** As quatro cores do SUN (decisão U0). Cada uma tem um ícone próprio na carta, para daltônicos. */
export const UNO_COLORS = ['cyan', 'pink', 'yellow', 'purple'] as const;
export type UnoColor = (typeof UNO_COLORS)[number];

/** Id único de cada cópia física (ex.: `pink-7-b`), porque o baralho tem cartas repetidas. */
export type UnoCardId = string;

/** Cartas coloridas com efeito: Pular, Inverter e +2. */
export const UNO_ACTION_KINDS = ['skip', 'reverse', 'drawTwo'] as const;
export type UnoActionKind = (typeof UNO_ACTION_KINDS)[number];

/**
 * Cartas sem cor: Coringa, Coringa +4 e Troca de Deck (quem joga troca a mão inteira com outro
 * jogador, à escolha dele).
 */
export const UNO_WILD_KINDS = ['wild', 'wildDrawFour', 'deckSwap'] as const;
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

export const UNO_DECK_SIZE = 110;
export const MAX_CARD_VALUE = 9;

/** Pontos de Pular, Inverter e +2 na contagem do fim da mão (RU-12). */
export const ACTION_CARD_POINTS = 20;
/** Pontos de cada coringa na contagem do fim da mão (RU-12). */
export const WILD_CARD_POINTS = 50;

const DRAW_TWO_AMOUNT = 2;
/** Cartas que o Coringa +4 manda comprar. */
export const DRAW_FOUR_AMOUNT = 4;
/** RUC-4: o 7 troca de mão com alguém e o 0 passa todas as mãos adiante. */
export const SWAP_HANDS_VALUE = 7;
export const ROTATE_HANDS_VALUE = 0;

/** Sufixos das cópias: 2 de cada carta colorida (exceto o 0). */
const COLORED_COPIES = ['a', 'b'] as const;
/**
 * Cópias de cada carta sem cor. A Troca de Deck tem duas: trocar a mão inteira pode virar a
 * partida, então ela continua mais rara que os outros coringas (2 em 110).
 */
const WILD_COPIES: Readonly<Record<UnoWildKind, readonly string[]>> = {
  wild: ['a', 'b', 'c', 'd'],
  wildDrawFour: ['a', 'b', 'c', 'd'],
  deckSwap: ['a', 'b'],
};

const numberCard = (color: UnoColor, value: number, copy: string): UnoNumberCard => ({
  id: `${color}-${value}-${copy}`,
  kind: 'number',
  color,
  value,
});

const actionCard = (color: UnoColor, kind: UnoActionKind, copy: string): UnoActionCard => ({
  id: `${color}-${kind}-${copy}`,
  kind,
  color,
});

const wildCard = (kind: UnoWildKind, copy: string): UnoWildCard => ({
  id: `${kind}-${copy}`,
  kind,
});

const ONE_TO_NINE = Array.from({ length: MAX_CARD_VALUE }, (_, i) => i + 1);

function colorSet(color: UnoColor): UnoCard[] {
  return [
    numberCard(color, 0, 'a'),
    ...ONE_TO_NINE.flatMap((value) => COLORED_COPIES.map((copy) => numberCard(color, value, copy))),
    ...UNO_ACTION_KINDS.flatMap((kind) =>
      COLORED_COPIES.map((copy) => actionCard(color, kind, copy)),
    ),
  ];
}

/**
 * O baralho completo de 110 cartas (seção 2.1, mais as duas Troca de Deck), sempre na mesma ordem.
 * É gerado em código: não há arquivo de dados nem licença de terceiros.
 */
export function createUnoDeck(): readonly UnoCard[] {
  return [
    ...UNO_COLORS.flatMap(colorSet),
    ...UNO_WILD_KINDS.flatMap((kind) => WILD_COPIES[kind].map((copy) => wildCard(kind, copy))),
  ];
}

/** Carta sem cor (Coringa, +4 ou Troca de Deck): quem joga escolhe a cor que vale depois dela. */
export function isWild(card: UnoCard): card is UnoWildCard {
  return card.kind === 'wild' || card.kind === 'wildDrawFour' || card.kind === 'deckSwap';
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
  switch (card.kind) {
    case 'number':
      return card.value;
    case 'skip':
    case 'reverse':
    case 'drawTwo':
      return ACTION_CARD_POINTS;
    case 'wild':
    case 'wildDrawFour':
    case 'deckSwap':
      return WILD_CARD_POINTS;
  }
}

/** Quantas cartas a carta faz o próximo comprar (+2 e +4); 0 nas outras. */
export function drawAmount(card: UnoCard): number {
  if (card.kind === 'drawTwo') return DRAW_TWO_AMOUNT;
  if (card.kind === 'wildDrawFour') return DRAW_FOUR_AMOUNT;
  return 0;
}
