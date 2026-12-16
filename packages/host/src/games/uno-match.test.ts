/**
 * Partidas inteiras de SUN pela rede em memória, do lobby ao fim, como um teste de ponta a
 * ponta sem navegador: 10 jogadores, todas as regras da casa ligadas, quedas e voltas.
 */
import {
  DEFAULT_UNO_SETTINGS,
  UNO_DECK_SIZE,
  UNO_MAX_PLAYERS,
  canFollowInPlay,
  exchangeCardOf,
  isIdenticalCard,
  isPlayable,
  isWild,
  needsSwapTarget,
  stackRuleOf,
  type UnoCard,
} from '@cah/engine-uno';
import { createSeededRandom } from '@cah/game-kit';
import type { GameSession, UnoView } from '@cah/protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { identityFor, setupRoomWith, viewOf } from '../testing/setup';
import { unoGame } from './uno';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/** Bem mais jogadas do que uma partida precisa: se passar disso, o teste falha em vez de travar. */
const MAX_PLAYS = 5_000;
const NAMES = ['Ana', 'Bia', 'Caio', 'Duda', 'Edu', 'Fê', 'Gabi', 'Hugo', 'Iara'];

const ALL_HOUSE_RULES = {
  ...DEFAULT_UNO_SETTINGS,
  scoring: 'singleHand',
  houseRules: {
    stacking: true,
    drawUntilPlayable: true,
    jumpIn: true,
    sevenZero: true,
    wildDrawFourChallenge: true,
    mirror: true,
    drawSequence: true,
  },
} as const;

function unoView(session: GameSession): UnoView {
  const view = viewOf(session);
  if (view.game !== 'uno') throw new Error('A sala deveria rodar o SUN');
  return view;
}

/**
 * A jogada de `card`, com a cor do coringa e o alvo da troca escolhidos do jeito mais simples.
 * Com `withChain`, junta as cartas que podem ir junto (Espelho e Sequência).
 */
function playIntent(view: UnoView, card: UnoCard, withChain = false) {
  const rules = view.settings.houseRules;
  const target = view.players.find((p) => p.id !== view.playerId && p.status === 'active');
  const chain = withChain ? chainAfter(view, card) : [];
  const last = chain.at(-1) ?? card;
  const exchange = exchangeCardOf(rules, [card, ...chain]);
  const needsTarget = exchange !== null && needsSwapTarget(rules, exchange);
  return {
    game: 'uno',
    type: 'playCard',
    cardId: card.id,
    color: isWild(last) ? 'pink' : undefined,
    targetId: needsTarget ? target?.id : undefined,
    chainIds: chain.length > 0 ? chain.map((c) => c.id) : undefined,
  } as const;
}

/** Todas as cartas da mão que podem ir em seguida, uma atrás da outra. */
function chainAfter(view: UnoView, lead: UnoCard): readonly UnoCard[] {
  const chain: UnoCard[] = [];
  for (;;) {
    const previous = chain.at(-1) ?? lead;
    const next = view.hand.find(
      (c) =>
        c.id !== lead.id &&
        !chain.includes(c) &&
        canFollowInPlay(c, previous, view.settings.houseRules),
    );
    if (!next) return chain;
    chain.push(next);
  }
}

/** Um passo da partida: às vezes alguém corta fora da vez; senão, joga quem tem a vez. */
function step(sessions: readonly GameSession[], plays: number): void {
  const views = sessions.map(unoView);
  const turn = views[0]?.phase;
  if (turn?.kind !== 'turn') return;

  if (plays % 3 === 0) {
    for (const [i, view] of views.entries()) {
      const twin = view.hand.find((card) => isIdenticalCard(card, turn.topCard));
      if (twin && view.playerId !== turn.currentId) {
        sessions[i]?.send(playIntent(view, twin));
        return;
      }
    }
  }

  const index = views.findIndex((view) => view.playerId === turn.currentId);
  const session = sessions[index];
  const view = views[index];
  if (!session || !view || view.phase.kind !== 'turn') return;
  const { phase } = view;
  if (phase.drawFourBy !== null && plays % 2 === 0) {
    session.send({ game: 'uno', type: 'challengeDrawFour' });
    return;
  }
  const options = phase.drawnCardId
    ? view.hand.filter((card) => card.id === phase.drawnCardId)
    : view.hand;
  const stack = stackRuleOf(view.settings.houseRules);
  const card = options.find((c) =>
    isPlayable(c, phase.topCard, phase.color, phase.drawPenalty, stack),
  );
  if (card) session.send(playIntent(view, card, !phase.drawnCardId && plays % 2 === 1));
  else session.send({ game: 'uno', type: phase.drawnCardId ? 'passTurn' : 'drawCard' });
}

describe('partida completa do SUN pela rede', () => {
  it('10 jogadores, todas as regras da casa, com quedas: a partida termina sem perder cartas', () => {
    const room = setupRoomWith(unoGame({ settings: ALL_HOUSE_RULES }), {
      random: createSeededRandom(11),
    });
    const players = NAMES.map((name) => room.join(identityFor(name)));
    room.host.command({ type: 'startGame' });
    const sessions = [room.host, ...players.map((p) => p.session)];
    expect(unoView(room.host).players).toHaveLength(UNO_MAX_PLAYERS);

    let plays = 0;
    let longestPlay = 0;
    for (; unoView(room.host).phase.kind === 'turn'; plays++) {
      if (plays > MAX_PLAYS) throw new Error('A partida nunca terminou');
      // De tempos em tempos alguém cai e volta logo (F5 no meio da partida).
      if (plays % 97 === 50) players[plays % NAMES.length]?.transport.simulateReconnect();
      step(sessions, plays);

      const view = unoView(room.host);
      if (view.phase.kind !== 'turn') break;
      const inHands = view.players.reduce((sum, p) => sum + p.handSize, 0);
      // Mãos + monte nunca passam do baralho (o resto está no descarte).
      expect(inHands + view.drawPileSize).toBeLessThanOrEqual(UNO_DECK_SIZE);
      longestPlay = Math.max(longestPlay, view.phase.lastPlay?.cards.length ?? 0);
    }

    // Alguém juntou cartas numa jogada só (Espelho ou Sequência).
    expect(longestPlay).toBeGreaterThan(1);

    const final = unoView(room.host);
    expect(final.phase.kind).toBe('gameOver');
    // Cada um continua vendo só a própria mão até o fim.
    for (const session of sessions) {
      const view = unoView(session);
      expect(view.hand).toHaveLength(
        view.players.find((p) => p.id === view.playerId)?.handSize ?? -1,
      );
    }
  });
});
