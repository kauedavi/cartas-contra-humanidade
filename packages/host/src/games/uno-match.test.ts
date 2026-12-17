/**
 * Partidas inteiras de SUN pela rede em memória, do lobby ao fim, como um teste de ponta a
 * ponta sem navegador: 10 jogadores, todas as regras da casa ligadas (e, numa delas, os três
 * pacotes de cartas), quedas e voltas.
 */
import {
  DEFAULT_UNO_SETTINGS,
  GIFT_SIZE,
  NO_PACKS,
  UNO_MAX_PLAYERS,
  canFollowInPlay,
  canPlayCard,
  hasAnyPack,
  isIdenticalCard,
  isWild,
  packOf,
  playContextOfView,
  playEffectKinds,
  targetNeedOf,
  unoDeckSize,
  type UnoCard,
  type UnoSettings,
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

const ALL_HOUSE_RULES: UnoSettings = {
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
  packs: NO_PACKS,
};

const ALL_PACKS: UnoSettings = {
  ...ALL_HOUSE_RULES,
  packs: { eclipse: true, supernova: true, orbit: true },
};

function unoView(session: GameSession): UnoView {
  const view = viewOf(session);
  if (view.game !== 'uno') throw new Error('A sala deveria rodar o SUN');
  return view;
}

/**
 * A jogada de `card`, com a cor do coringa, o alvo e os presentes escolhidos do jeito mais
 * simples. Com `withChain`, junta as cartas que podem ir junto (Espelho e Sequência).
 */
function playIntent(view: UnoView, card: UnoCard, withChain = false) {
  const rules = view.settings.houseRules;
  const chain = withChain ? chainAfter(view, card) : [];
  const cards = [card, ...chain];
  const last = chain.at(-1) ?? card;
  const topEffect = view.phase.kind === 'turn' ? view.phase.topEffect : null;
  const kinds = playEffectKinds(cards, topEffect);
  const need = targetNeedOf(rules, cards, kinds);
  const target = view.players.find(
    (p) => p.id !== view.playerId && p.status === 'active' && (need !== 'pack' || p.connected),
  );
  const gifts = kinds.includes('gift') ? giftsFor(view, cards) : [];
  return {
    game: 'uno',
    type: 'playCard',
    cardId: card.id,
    color: isWild(last) ? 'pink' : undefined,
    targetId: need === 'none' ? undefined : target?.id,
    chainIds: chain.length > 0 ? chain.map((c) => c.id) : undefined,
    giftIds: gifts.length > 0 ? gifts : undefined,
  } as const;
}

/** Presente de Grego: as primeiras cartas que sobram, sem nunca zerar a mão. */
function giftsFor(view: UnoView, cards: readonly UnoCard[]): string[] {
  const remaining = view.hand.filter((card) => !cards.includes(card));
  const count = Math.max(0, Math.min(GIFT_SIZE, remaining.length - 1));
  return remaining.slice(0, count).map((card) => card.id);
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
  const context = playContextOfView(view);
  const card = context ? options.find((c) => canPlayCard(c, context)) : undefined;
  if (card) session.send(playIntent(view, card, !phase.drawnCardId && plays % 2 === 1));
  else session.send({ game: 'uno', type: phase.drawnCardId ? 'passTurn' : 'drawCard' });
}

describe('partida completa do SUN pela rede', () => {
  it.each([
    ['todas as regras da casa', ALL_HOUSE_RULES, 11],
    ['todas as regras da casa e os três pacotes', ALL_PACKS, 13],
  ] as const)(
    '10 jogadores, %s, com quedas: a partida termina sem perder cartas',
    (_, settings, seed) => {
      const room = setupRoomWith(unoGame({ settings }), { random: createSeededRandom(seed) });
      const players = NAMES.map((name) => room.join(identityFor(name)));
      room.host.command({ type: 'startGame' });
      const sessions = [room.host, ...players.map((p) => p.session)];
      expect(unoView(room.host).players).toHaveLength(UNO_MAX_PLAYERS);
      const deckSize = unoDeckSize(settings.packs);

      let plays = 0;
      let longestPlay = 0;
      let hasPlayedPackCard = false;
      for (; unoView(room.host).phase.kind === 'turn'; plays++) {
        if (plays > MAX_PLAYS) throw new Error('A partida nunca terminou');
        // De tempos em tempos alguém cai e volta logo (F5 no meio da partida).
        if (plays % 97 === 50) players[plays % NAMES.length]?.transport.simulateReconnect();
        step(sessions, plays);

        const view = unoView(room.host);
        if (view.phase.kind !== 'turn') break;
        const inHands = view.players.reduce((sum, p) => sum + p.handSize, 0);
        // Mãos + monte nunca passam do baralho (o resto está no descarte).
        expect(inHands + view.drawPileSize).toBeLessThanOrEqual(deckSize);
        const played = view.phase.lastPlay?.cards ?? [];
        longestPlay = Math.max(longestPlay, played.length);
        hasPlayedPackCard ||= played.some((card) => packOf(card.kind) !== null);
        // Todos recebem a mesma mesa (a visão de cada um passou pelo schema da rede).
        for (const session of sessions) {
          expect(unoView(session).phase).toMatchObject({ currentId: view.phase.currentId });
        }
      }

      // Alguém juntou cartas numa jogada só (Espelho ou Sequência).
      expect(longestPlay).toBeGreaterThan(1);
      // Com os pacotes ligados, as cartas deles foram para a mesa (e as visões passaram pela rede).
      expect(hasPlayedPackCard).toBe(hasAnyPack(settings.packs));

      const final = unoView(room.host);
      expect(final.phase.kind).toBe('gameOver');
      // Cada um continua vendo só a própria mão até o fim.
      for (const session of sessions) {
        const view = unoView(session);
        expect(view.hand).toHaveLength(
          view.players.find((p) => p.id === view.playerId)?.handSize ?? -1,
        );
      }
    },
  );
});
