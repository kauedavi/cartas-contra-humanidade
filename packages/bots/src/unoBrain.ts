import {
  UNO_COLORS,
  canFollowInPlay,
  exchangeCardOf,
  isIdenticalCard,
  isPlayable,
  isWild,
  needsSwapTarget,
  stackRuleOf,
  type UnoCard,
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
  /** Desafiar um +4 recebido (com a regra ligada). */
  challengeDrawFour: 0.3,
  /** Cortar fora da vez com uma carta idêntica ao topo (com a regra ligada). */
  jumpIn: 0.35,
} as const;

/**
 * A próxima jogada de um bot no SUN, olhando só a própria visão (como um jogador de verdade).
 * Joga com lógica: só cartas válidas, guarda os coringas para quando não tiver outra, escolhe
 * a cor que mais tem na mão e troca de mão com quem tem menos cartas. `null` = nada a fazer.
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
  if (phase.currentId !== me.id) return jumpInMove(view, random);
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
  const stack = stackRuleOf(view.settings.houseRules);
  const playable = options.filter((card) =>
    isPlayable(card, phase.topCard, phase.color, phase.drawPenalty, stack),
  );
  const card = bestCard(playable, view.hand, random);
  if (!card) return { game: 'uno', type: phase.drawnCardId ? 'passTurn' : 'drawCard' };

  // Depois de comprar, só a carta comprada pode ir, e sozinha.
  const play = playIntent(view, card, phase.drawnCardId === null, random);
  const cardsLeft = view.hand.length - 1 - (play.chainIds?.length ?? 0);
  const shouldCall =
    cardsLeft === 1 && !hasCalled && !chance(random, UNO_BOT_HABITS.forgetLastCall);
  return shouldCall ? { game: 'uno', type: 'callLastCard' } : play;
}

/** Corte (RUC-3): fora da vez, joga uma carta idêntica à do topo (às vezes). */
function jumpInMove(view: UnoView, random: RandomSource): UnoIntent | null {
  const { phase } = view;
  if (phase.kind !== 'turn' || !view.settings.houseRules.jumpIn) return null;
  const twin = view.hand.find((card) => isIdenticalCard(card, phase.topCard));
  if (!twin || !chance(random, UNO_BOT_HABITS.jumpIn)) return null;
  return playIntent(view, twin, false, random);
}

/**
 * A melhor carta entre as válidas: as coloridas antes dos coringas (que salvam qualquer
 * situação) e, entre as coloridas, a da cor que o bot mais tem (para continuar jogando).
 */
function bestCard(
  playable: readonly UnoCard[],
  hand: readonly UnoCard[],
  random: RandomSource,
): UnoCard | undefined {
  const colored = playable.filter((card) => !isWild(card));
  if (colored.length === 0) return pickOne(playable, random);
  const count = (color: UnoColor) => hand.filter((c) => !isWild(c) && c.color === color).length;
  const most = Math.max(...colored.map((card) => (isWild(card) ? 0 : count(card.color))));
  return pickOne(
    colored.filter((card) => !isWild(card) && count(card.color) === most),
    random,
  );
}

/** A jogada de `card` com a cor, o alvo da troca e as cartas que vão junto (Espelho, Sequência). */
function playIntent(
  view: UnoView,
  card: UnoCard,
  canChain: boolean,
  random: RandomSource,
): PlayIntent {
  const rules = view.settings.houseRules;
  const chain = canChain ? chainAfter(view, card) : [];
  const played = [card, ...chain];
  const last = chain.at(-1) ?? card;
  const exchange = exchangeCardOf(rules, played);
  const needsTarget = exchange !== null && needsSwapTarget(rules, exchange);
  const remaining = view.hand.filter((c) => !played.includes(c));
  return {
    game: 'uno',
    type: 'playCard',
    cardId: card.id,
    color: isWild(last) ? favoriteColor(remaining, random) : undefined,
    targetId: needsTarget ? smallestHandOpponent(view) : undefined,
    chainIds: chain.length > 0 ? chain.map((c) => c.id) : undefined,
  };
}

/** As cartas da mão que podem ir em seguida na mesma jogada, uma atrás da outra. */
function chainAfter(view: UnoView, lead: UnoCard): readonly UnoCard[] {
  const chain: UnoCard[] = [];
  for (;;) {
    const previous = chain.at(-1) ?? lead;
    const next = view.hand.find(
      (c) =>
        c !== lead && !chain.includes(c) && canFollowInPlay(c, previous, view.settings.houseRules),
    );
    if (!next) return chain;
    chain.push(next);
  }
}

/** A cor que o bot mais tem nas cartas que sobram (sem nenhuma, uma qualquer). */
function favoriteColor(hand: readonly UnoCard[], random: RandomSource): UnoColor {
  const count = (color: UnoColor) => hand.filter((c) => !isWild(c) && c.color === color).length;
  const most = Math.max(...UNO_COLORS.map(count));
  return (
    pickOne(
      UNO_COLORS.filter((color) => count(color) === most),
      random,
    ) ?? 'cyan'
  );
}

/** Com quem vale trocar de mão: o adversário (na mão atual) com menos cartas. */
function smallestHandOpponent(view: UnoView): string | undefined {
  const opponents = view.players.filter((p) => p.id !== view.playerId && p.status === 'active');
  const fewest = Math.min(...opponents.map((p) => p.handSize));
  return opponents.find((p) => p.handSize === fewest)?.id;
}
