import {
  UNO_COLORS,
  canBeTarget,
  canFollowInPlay,
  canPlayCard,
  canPlayTogether,
  findEffect,
  giftCountFor,
  isIdenticalCard,
  isWild,
  playContextOfView,
  playEffectKinds,
  targetNeedOf,
  type TargetNeed,
  type UnoCard,
  type UnoCardKind,
  type UnoColor,
} from '@cah/engine-uno';
import type { RandomSource } from '@cah/game-kit';
import type { UnoIntent, UnoView } from '@cah/protocol';
import { chance, pickOne } from './chance';

type TurnPhase = Extract<UnoView['phase'], { kind: 'turn' }>;
type PlayIntent = Extract<UnoIntent, { type: 'playCard' }>;

/**
 * Probabilidades do "jeito de jogar" do bot. Ele não joga perfeito de propósito: às vezes
 * esquece de gritar "SUN!" (para dar para testar o "Pegou!") e nem sempre desafia ou corta.
 */
export const UNO_BOT_HABITS = {
  /** Esquecer de avisar "SUN!" antes de ficar com 1 carta. */
  forgetLastCall: 0.2,
  /** Apertar "Pegou!" em quem ficou com 1 carta sem avisar. */
  catchOthers: 0.6,
  /** Desafiar um +4 (ou +10) recebido (com a regra ligada). */
  challengeDrawFour: 0.3,
  /** Cortar fora da vez com uma carta idêntica ao topo (com a regra ligada). */
  jumpIn: 0.35,
} as const;

/**
 * A próxima jogada de um bot no SUN, olhando só a própria visão (como um jogador de verdade).
 * Joga com lógica: só cartas válidas, guarda os coringas para quando não tiver outra, escolhe
 * a cor que mais tem na mão e ataca quem está mais perto de vencer. `null` = nada a fazer.
 */
export function chooseUnoMove(view: UnoView, random: RandomSource): UnoIntent | null {
  const { phase } = view;
  if (phase.kind !== 'turn') return null;
  const me = view.players.find((p) => p.id === view.playerId);
  if (!me || me.status !== 'active') return null;

  if (view.hand.length === 1 && !me.calledLastCard) return { game: 'uno', type: 'callLastCard' };
  const risk = phase.lastCardRisk;
  if (risk !== null && risk !== me.id && chance(random, UNO_BOT_HABITS.catchOthers)) {
    return { game: 'uno', type: 'catchLastCard', targetId: risk };
  }
  if (phase.currentId !== me.id) return jumpInMove(view, phase, random);
  return ownTurnMove(view, phase, me.calledLastCard, random);
}

/**
 * Jogada segura quando a anterior foi recusada (não deveria acontecer): na própria vez,
 * passar ou comprar sempre é aceito; fora dela, esperar.
 */
export function fallbackUnoMove(view: UnoView): UnoIntent | null {
  const { phase } = view;
  if (phase.kind !== 'turn' || phase.currentId !== view.playerId) return null;
  return { game: 'uno', type: phase.drawnCardId ? 'passTurn' : 'drawCard' };
}

function ownTurnMove(
  view: UnoView,
  phase: TurnPhase,
  hasCalled: boolean,
  random: RandomSource,
): UnoIntent {
  if (phase.drawFourBy !== null && chance(random, UNO_BOT_HABITS.challengeDrawFour)) {
    return { game: 'uno', type: 'challengeDrawFour' };
  }
  const options = phase.drawnCardId
    ? view.hand.filter((card) => card.id === phase.drawnCardId)
    : view.hand;
  const context = playContextOfView(view);
  const playable = context ? options.filter((card) => canPlayCard(card, context)) : [];
  // Apagão Solar: sem saber a cor, o coringa é a única jogada garantida.
  const isBlind = phase.color === null;
  const card = bestCard(playable, view.hand, isBlind, random);
  if (!card) return { game: 'uno', type: phase.drawnCardId ? 'passTurn' : 'drawCard' };

  // Depois de comprar, só a carta comprada pode ir, e sozinha.
  const play = playIntent(view, phase, card, phase.drawnCardId === null, random);
  const leaving = 1 + (play.chainIds?.length ?? 0) + (play.giftIds?.length ?? 0);
  const shouldCall =
    view.hand.length - leaving === 1 &&
    !hasCalled &&
    !chance(random, UNO_BOT_HABITS.forgetLastCall);
  return shouldCall ? { game: 'uno', type: 'callLastCard' } : play;
}

/** Corte (RUC-3): fora da vez, joga uma carta idêntica à do topo (às vezes). */
function jumpInMove(view: UnoView, phase: TurnPhase, random: RandomSource): UnoIntent | null {
  if (!view.settings.houseRules.jumpIn) return null;
  // Quem está congelado ou na Mira não corta.
  const isLosingTurns =
    findEffect(phase.effects, 'frozen', view.playerId) !== undefined ||
    findEffect(phase.effects, 'marked', view.playerId) !== undefined;
  const twin = view.hand.find((card) => isIdenticalCard(card, phase.topCard));
  if (isLosingTurns || !twin || !chance(random, UNO_BOT_HABITS.jumpIn)) return null;
  return playIntent(view, phase, twin, false, random);
}

const colorCount = (hand: readonly UnoCard[], color: UnoColor) =>
  hand.filter((c) => !isWild(c) && c.color === color).length;

/**
 * A melhor carta entre as válidas: as coloridas antes dos coringas (que salvam qualquer
 * situação) e, entre as coloridas, a da cor que o bot mais tem (para continuar jogando). Sem
 * saber a cor (`isBlind`), o coringa vem primeiro.
 */
function bestCard(
  playable: readonly UnoCard[],
  hand: readonly UnoCard[],
  isBlind: boolean,
  random: RandomSource,
): UnoCard | undefined {
  const wilds = playable.filter(isWild);
  if (isBlind && wilds.length > 0) return pickOne(wilds, random);
  const colored = playable.filter((card) => !isWild(card));
  if (colored.length === 0) return pickOne(playable, random);
  const most = Math.max(
    ...colored.map((card) => (isWild(card) ? 0 : colorCount(hand, card.color))),
  );
  return pickOne(
    colored.filter((card) => !isWild(card) && colorCount(hand, card.color) === most),
    random,
  );
}

/**
 * A jogada de `card` com a cor, o alvo, as cartas que vão junto (Espelho, Sequência) e os
 * presentes (Presente de Grego).
 */
function playIntent(
  view: UnoView,
  phase: TurnPhase,
  card: UnoCard,
  canChain: boolean,
  random: RandomSource,
): PlayIntent {
  const chain = canChain ? chainAfter(view, phase, card) : [];
  const played = [card, ...chain];
  const last = chain.at(-1) ?? card;
  const kinds = playEffectKinds(played, phase.topEffect);
  const need = targetNeedOf(view.settings.houseRules, played, kinds);
  const remaining = view.hand.filter((c) => !played.includes(c));
  const gifts = kinds.includes('gift') ? worstCards(remaining) : [];
  return {
    game: 'uno',
    type: 'playCard',
    cardId: card.id,
    color: isWild(last) ? favoriteColor(remaining, random) : undefined,
    targetId: need === 'none' ? undefined : targetFor(view, need, kinds),
    chainIds: chain.length > 0 ? chain.map((c) => c.id) : undefined,
    giftIds: gifts.length > 0 ? gifts.map((c) => c.id) : undefined,
  };
}

/** As cartas da mão que podem ir em seguida na mesma jogada, uma atrás da outra. */
function chainAfter(view: UnoView, phase: TurnPhase, lead: UnoCard): readonly UnoCard[] {
  const rules = view.settings.houseRules;
  const chain: UnoCard[] = [];
  for (;;) {
    const previous = chain.at(-1) ?? lead;
    const next = view.hand.find(
      (c) =>
        c !== lead &&
        !chain.includes(c) &&
        canFollowInPlay(c, previous, rules) &&
        canPlayTogether([lead, ...chain, c], phase.topEffect),
    );
    if (!next) return chain;
    chain.push(next);
  }
}

/** A cor que o bot mais tem nas cartas que sobram (sem nenhuma, uma qualquer). */
function favoriteColor(hand: readonly UnoCard[], random: RandomSource): UnoColor {
  const most = Math.max(...UNO_COLORS.map((color) => colorCount(hand, color)));
  return (
    pickOne(
      UNO_COLORS.filter((color) => colorCount(hand, color) === most),
      random,
    ) ?? 'cyan'
  );
}

/**
 * O alvo da jogada: no Assalto, quem tem mais cartas (há mais para pegar); nos outros ataques,
 * nos presentes e nas trocas de mão, quem tem menos (o mais perto de vencer).
 */
function targetFor(
  view: UnoView,
  need: TargetNeed,
  kinds: readonly (UnoCardKind | null)[],
): string | undefined {
  const candidates = view.players.filter((p) =>
    canBeTarget(view.players, need, view.playerId, p.id),
  );
  if (candidates.length === 0) return undefined;
  const sizes = candidates.map((p) => p.handSize);
  const wanted = kinds.includes('heist') ? Math.max(...sizes) : Math.min(...sizes);
  return candidates.find((p) => p.handSize === wanted)?.id;
}

/** Presente de Grego: as cartas que menos ajudam o bot (das cores que ele menos tem; coringas por último). */
function worstCards(remaining: readonly UnoCard[]): readonly UnoCard[] {
  const keepValue = (card: UnoCard) =>
    isWild(card) ? remaining.length + 1 : colorCount(remaining, card.color);
  return [...remaining]
    .sort((a, b) => keepValue(a) - keepValue(b))
    .slice(0, giftCountFor(remaining.length));
}
