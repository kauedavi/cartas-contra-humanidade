import { isWild, type UnoCard, type UnoCardId, type UnoCardKind, type UnoColor } from '../cards';
import { findEffect } from '../effects';
import { GIFT_SIZE } from '../packRules';
import { canPlayCard } from '../playable';
import { playContextOf } from '../playContext';
import { findPlayer, type PlayerId, type UnoPlayer } from '../players';
import type { UnoError } from '../result';
import type { UnoGameState, UnoTurn } from '../state';
import { canPlayTogether, resolvePlayedCards } from './chain';
import { playEffectKinds } from './echo';
import { turnForPlay } from './jumpIn';
import { exchangeCardOf } from './sevenZero';
import { resolveTarget, targetNeedOf } from './targets';

/**
 * O que vem junto com a carta: a cor das cartas sem cor (RU-05), o alvo (7, Troca de Deck e
 * cartas de pacote com alvo), as cartas que seguem na mesma jogada (Espelho e Sequência) e as
 * cartas dadas no Presente de Grego.
 */
export interface PlayChoices {
  readonly color?: UnoColor;
  readonly targetId?: PlayerId;
  readonly chainIds?: readonly UnoCardId[];
  readonly giftIds?: readonly UnoCardId[];
}

/** Uma carta da jogada e o efeito que ela tem (o Eco repete o de outra carta). */
export interface PlayedEffect {
  readonly card: UnoCard;
  /** O tipo da carta ou, no Eco, o efeito repetido (`null` = nenhum). */
  readonly kind: UnoCardKind | null;
  /** A cor do efeito: a da carta ou, nas sem cor, a escolhida. */
  readonly color: UnoColor;
}

/** Uma jogada válida, pronta para ir para a mesa. */
export interface PreparedPlay {
  readonly kind: 'play';
  /** A vez de quem joga (com o Corte, a vez "roubada"). */
  readonly turn: UnoTurn;
  /** Quem joga, com a mão de antes da jogada. */
  readonly player: UnoPlayer;
  readonly cards: readonly UnoCard[];
  readonly effects: readonly PlayedEffect[];
  /** Erupção Solar: os números da cor dela que vão junto para o descarte. */
  readonly extras: readonly UnoCard[];
  /** A cor que vale depois da jogada. */
  readonly color: UnoColor;
  /** A carta que troca de mãos (7, 0, Troca de Deck), se houver. */
  readonly exchange: UnoCard | null;
  readonly targetId: PlayerId | null;
  /** Presente de Grego: as cartas dadas ao alvo. */
  readonly gifts: readonly UnoCard[];
}

/** Apagão Solar: a carta não combina com a cor escondida. Não é erro: é uma tentativa errada. */
export interface BlackoutMiss {
  readonly kind: 'miss';
  readonly turn: UnoTurn;
  readonly playerId: PlayerId;
  readonly card: UnoCard;
}

/**
 * Confere a jogada (RU-04, RU-05 e as regras dos pacotes) na ordem: de quem é a vez, as cartas
 * que vão juntas, a cor, o alvo, os presentes e, por fim, se a carta combina com a mesa.
 */
export function preparePlay(
  state: UnoGameState,
  playerId: PlayerId,
  cardId: UnoCardId,
  choices: PlayChoices,
): PreparedPlay | BlackoutMiss | UnoError {
  const { phase } = state;
  if (phase.kind !== 'turn') return 'wrong-phase';
  const player = findPlayer(state.players, playerId);
  const card = player?.hand.find((c) => c.id === cardId);
  const turn = turnForPlay(state, phase, playerId, card);
  if (typeof turn === 'string') return turn;
  if (!player || !card) return 'card-not-in-hand';
  const chainIds = choices.chainIds ?? [];
  // Depois de comprar, só a carta comprada pode ir para a mesa, e sozinha.
  if (turn.drawnCardId !== null && (turn.drawnCardId !== cardId || chainIds.length > 0)) {
    return 'only-drawn-card';
  }

  const { houseRules } = state.settings;
  const cards = resolvePlayedCards(houseRules, player.hand, card, chainIds);
  if (typeof cards === 'string') return cards;
  if (!canPlayTogether(cards, turn.topEffect)) return 'chain-not-allowed';
  const kinds = playEffectKinds(cards, turn.topEffect);
  const resolved = resolveColor(cards.at(-1) ?? card, choices.color);
  if ('error' in resolved) return resolved.error;
  const need = targetNeedOf(houseRules, cards, kinds);
  const target = resolveTarget(state, need, playerId, choices.targetId);
  if ('error' in target) return target.error;

  const effects = cards.map((c, i): PlayedEffect => ({
    card: c,
    kind: kinds[i] ?? null,
    color: isWild(c) ? resolved.color : c.color,
  }));
  const extras = flareExtras(player.hand, cards, effects);
  const gifts = resolveGifts(player.hand, [...cards, ...extras], effects, choices.giftIds ?? []);
  if (gifts === null) return 'invalid-gift';

  const refusal = refusalOf(state, turn, card);
  if (refusal === 'miss') return { kind: 'miss', turn, playerId, card };
  if (refusal !== null) return refusal;
  return {
    kind: 'play',
    turn,
    player,
    cards,
    effects,
    extras,
    color: resolved.color,
    exchange: exchangeCardOf(houseRules, cards),
    targetId: target.targetId,
    gifts,
  };
}

/** Carta sem cor exige a cor escolhida; as outras cartas ficam com a própria cor. */
function resolveColor(
  card: UnoCard,
  chosen: UnoColor | undefined,
): { readonly color: UnoColor } | { readonly error: UnoError } {
  if (isWild(card)) return chosen === undefined ? { error: 'color-required' } : { color: chosen };
  return chosen === undefined ? { color: card.color } : { error: 'color-not-allowed' };
}

/** Por que a carta não pode ir para a mesa (`null` = pode; `miss` = errou no Apagão Solar). */
function refusalOf(state: UnoGameState, turn: UnoTurn, lead: UnoCard): UnoError | 'miss' | null {
  const context = playContextOf(state, turn, turn.currentId);
  if (canPlayCard(lead, context)) return null;
  if (context.isGravity && isWild(lead)) return 'gravity-active';
  if (turn.drawPenalty > 0) return 'penalty-pending';
  if (context.lockedColor !== null) return 'color-locked';
  if (findEffect(turn.effects, 'blackout') && !isWild(lead)) return 'miss';
  return 'card-not-playable';
}

/** Erupção Solar: os números da cor dela que estão na mão vão junto (ações e coringas ficam). */
function flareExtras(
  hand: readonly UnoCard[],
  cards: readonly UnoCard[],
  effects: readonly PlayedEffect[],
): readonly UnoCard[] {
  const colors = new Set(effects.filter((e) => e.kind === 'solarFlare').map((e) => e.color));
  if (colors.size === 0) return [];
  const played = new Set(cards.map((c) => c.id));
  return hand.filter((c) => !played.has(c.id) && c.kind === 'number' && colors.has(c.color));
}

/**
 * Quantas cartas o Presente de Grego dá quando sobram `remaining` cartas na mão depois da jogada:
 * até 2, sem nunca zerar a mão de quem dá (a interface e os bots pedem a mesma quantidade).
 */
export function giftCountFor(remaining: number): number {
  return Math.max(0, Math.min(GIFT_SIZE, remaining - 1));
}

/**
 * Presente de Grego: as cartas dadas, exatamente `giftCountFor(cartas que sobram)`. `null` se a
 * escolha não vale (ou se mandou presentes sem Presente de Grego).
 */
function resolveGifts(
  hand: readonly UnoCard[],
  leaving: readonly UnoCard[],
  effects: readonly PlayedEffect[],
  giftIds: readonly UnoCardId[],
): readonly UnoCard[] | null {
  if (!effects.some((e) => e.kind === 'gift')) return giftIds.length === 0 ? [] : null;
  const gone = new Set(leaving.map((c) => c.id));
  const remaining = hand.filter((c) => !gone.has(c.id));
  const required = giftCountFor(remaining.length);
  if (giftIds.length !== required || new Set(giftIds).size !== required) return null;
  const gifts = remaining.filter((c) => giftIds.includes(c.id));
  return gifts.length === required ? gifts : null;
}
