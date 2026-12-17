/**
 * Simula partidas inteiras de SUN com eventos aleatórios (quedas, prazos, "SUN!", "Pegou!",
 * entradas e saídas, cortes, trocas de mão, desafios do +4, espelhos, sequências de +2/+4,
 * cartas dos pacotes Eclipse, Supernova e Órbita, e migração de anfitrião) e confere, a cada
 * passo, as regras que nunca podem ser quebradas.
 */
import { createSeededRandom, type RandomSource } from '@cah/game-kit';
import { describe, expect, it } from 'vitest';
import type { UnoAction } from './actions';
import { DRAW_FOUR_AMOUNT, UNO_COLORS, isWild, packOf, type UnoCard, type UnoColor } from './cards';
import { playersOf, subjectOf } from './effects';
import { applyUnoAction } from './game';
import {
  CONSTELLATION_GOAL,
  FREEZE_TURNS,
  GIFT_SIZE,
  MAX_DRAW_PENALTY,
  SATELLITE_TURNS,
} from './packRules';
import { unoDeckSize } from './packs';
import { canFollowInPlay, canPlayCard, isIdenticalCard } from './playable';
import { playContextOf } from './playContext';
import { playEffectKinds } from './rules/echo';
import { nextEffectExpiry } from './rules/expire';
import { restoreUnoGame } from './rules/restore';
import { canBeTarget, targetNeedOf } from './rules/targets';
import { UNO_MAX_PLAYERS } from './settings';
import { topCard, type UnoGameState, type UnoTurn } from './state';
import { countCards, lobbyWith, type SettingsOverrides } from './testing/fixtures';
import { getUnoPlayerView } from './views';

const MAX_STEPS = 20_000;
const STEP_MS = 60_000;
/** As cartas de pacote só mudam no começo da mão: conferir de vez em quando basta. */
const PACK_CHECK_EVERY = 50;

const pick = <T>(items: readonly T[], random: RandomSource): T | undefined =>
  items[Math.floor(random() * items.length)];

function playAction(
  state: UnoGameState,
  playerId: string,
  card: UnoCard,
  random: RandomSource,
  chain: readonly UnoCard[] = [],
): UnoAction {
  const cards = [card, ...chain];
  const last = chain.at(-1) ?? card;
  const color: UnoColor | undefined = isWild(last) ? pick(UNO_COLORS, random) : undefined;
  const topEffect = state.phase.kind === 'turn' ? state.phase.topEffect : null;
  const kinds = playEffectKinds(cards, topEffect);
  const need = targetNeedOf(state.settings.houseRules, cards, kinds);
  const targets = state.players.filter(
    (p) => need !== 'none' && canBeTarget(state.players, need, playerId, p.id),
  );
  const targetId = pick(targets, random)?.id;
  const giftIds = kinds.includes('gift') ? giftsFor(state, playerId, cards) : [];
  return {
    type: 'playCard',
    playerId,
    cardId: card.id,
    ...(color ? { color } : {}),
    ...(targetId ? { targetId } : {}),
    ...(chain.length > 0 ? { chainIds: chain.map((c) => c.id) } : {}),
    ...(giftIds.length > 0 ? { giftIds } : {}),
  };
}

/** Presente de Grego: as primeiras cartas que sobram (às vezes uma a mais, para ser recusado). */
function giftsFor(state: UnoGameState, playerId: string, cards: readonly UnoCard[]): string[] {
  const hand = state.players.find((p) => p.id === playerId)?.hand ?? [];
  const rest = hand.filter((c) => !cards.includes(c));
  return rest.slice(0, Math.max(0, Math.min(GIFT_SIZE, rest.length - 1))).map((c) => c.id);
}

/** Espelho e Sequência (RUC-6, RUC-7): às vezes junta à jogada as cartas que podem ir junto. */
function chainAfter(
  state: UnoGameState,
  hand: readonly UnoCard[],
  lead: UnoCard,
  random: RandomSource,
): readonly UnoCard[] {
  const chain: UnoCard[] = [];
  for (;;) {
    const previous = chain.at(-1) ?? lead;
    const options = hand.filter(
      (c) =>
        c.id !== lead.id &&
        !chain.includes(c) &&
        canFollowInPlay(c, previous, state.settings.houseRules),
    );
    const next = pick(options, random);
    if (!next || random() < 0.3) return chain;
    chain.push(next);
  }
}

/** Corte (RUC-3): alguém fora da vez com uma carta idêntica à do topo, se houver. */
function jumpInAction(state: UnoGameState, random: RandomSource): UnoAction | null {
  if (!state.settings.houseRules.jumpIn || state.phase.kind !== 'turn') return null;
  const top = topCard(state);
  for (const player of state.players) {
    const twin = player.hand.find((card) => isIdenticalCard(card, top));
    if (twin && player.connected) return playAction(state, player.id, twin, random);
  }
  return null;
}

/** A jogada "normal" de quem tem a vez: joga uma carta válida, ou compra, ou passa. */
function turnAction(state: UnoGameState, turn: UnoTurn, random: RandomSource): UnoAction {
  const player = state.players.find((p) => p.id === turn.currentId);
  if (!player?.connected) return { type: 'timeout' };

  if (turn.drawFourChallenge !== null && random() < 0.5) {
    return { type: 'challengeDrawFour', playerId: player.id };
  }
  if (turn.drawnCardId !== null) {
    const drawn = player.hand.find((c) => c.id === turn.drawnCardId);
    return drawn && random() < 0.7
      ? playAction(state, player.id, drawn, random)
      : { type: 'passTurn', playerId: player.id };
  }

  const context = playContextOf(state, turn, player.id);
  const playable = player.hand.filter((c) => canPlayCard(c, context));
  const chosen = pick(playable, random);
  // Com acúmulo, quase sempre paga em vez de responder: com o Supernova, responder sempre faria
  // o acúmulo bater no teto a toda hora e a mão não acabaria nunca.
  const playChance = turn.drawPenalty > 0 ? 0.3 : 0.9;
  if (chosen && random() < playChance) {
    if (player.hand.length === 2 && random() < 0.5) {
      return { type: 'callLastCard', playerId: player.id };
    }
    const chain = chainAfter(state, player.hand, chosen, random);
    return playAction(state, player.id, chosen, random, chain);
  }
  return { type: 'drawCard', playerId: player.id };
}

/** Escolhe a próxima ação: a jogada "normal" da fase ou, às vezes, um evento aleatório. */
function nextAction(state: UnoGameState, random: RandomSource, step: number): UnoAction {
  const chaos = random();
  const someone = pick(state.players, random);
  const { phase } = state;
  const expiry = nextEffectExpiry(state);

  // O anfitrião encerra o Telescópio quando o tempo acaba.
  if (expiry !== null && expiry <= step * STEP_MS) return { type: 'expireEffects' };
  // A janela do "Pegou!" fecha na próxima jogada: metade das vezes alguém aproveita.
  if (phase.kind === 'turn' && phase.lastCardRisk !== null && someone && random() < 0.5) {
    return { type: 'catchLastCard', playerId: someone.id, targetId: phase.lastCardRisk };
  }
  if (chaos < 0.03 && someone) {
    return { type: 'setConnected', playerId: someone.id, connected: !someone.connected };
  }
  if (chaos < 0.05) return { type: 'timeout' };
  if (chaos < 0.055 && state.players.length < UNO_MAX_PLAYERS) {
    return { type: 'addPlayer', playerId: `n${step}`, name: `Novo ${step}` };
  }
  if (chaos < 0.058 && someone) return { type: 'removePlayer', playerId: someone.id };
  if (chaos < 0.08 && someone) return { type: 'callLastCard', playerId: someone.id };
  if (chaos < 0.2) {
    const jumpIn = jumpInAction(state, random);
    if (jumpIn) return jumpIn;
  }

  switch (phase.kind) {
    case 'turn':
      return turnAction(state, phase, random);
    case 'handOver':
      return { type: 'startNextHand' };
    case 'waitingForPlayers': {
      const offline = state.players.find((p) => !p.connected);
      return offline
        ? { type: 'setConnected', playerId: offline.id, connected: true }
        : { type: 'addPlayer', playerId: `n${step}`, name: `Novo ${step}` };
    }
    case 'lobby':
    case 'gameOver':
      return { type: 'startGame' };
  }
}

function expectedCards(state: UnoGameState): number {
  const { phase } = state;
  const noHand =
    phase.kind === 'lobby' || (phase.kind === 'waitingForPlayers' && phase.paused === null);
  return noHand ? 0 : unoDeckSize(state.settings.packs);
}

const DRAW_STEPS = [2, 4, 6, 10];

function checkInvariants(state: UnoGameState): void {
  // Todas as cartas do baralho (base + pacotes) existem exatamente uma vez durante a mão.
  expect(countCards(state)).toBe(expectedCards(state));
  expect(state.players.every((p) => p.score >= 0)).toBe(true);

  const { phase } = state;
  if (phase.kind !== 'turn') return;

  const current = state.players.find((p) => p.id === phase.currentId);
  // O jogador da vez está na mão e conectado (ou na folga de quem caiu, com prazo marcado).
  expect(current?.status).toBe('active');
  expect(current?.connected === true || phase.deadline !== null).toBe(true);
  expect([1, -1]).toContain(phase.direction);
  expect(UNO_COLORS).toContain(phase.color);
  expect(phase.drawPenalty).toBeGreaterThanOrEqual(0);
  expect(phase.drawPenalty).toBeLessThanOrEqual(MAX_DRAW_PENALTY);
  const { stacking, wildDrawFourChallenge } = state.settings.houseRules;
  const { eclipse, supernova } = state.settings.packs;
  // Sem acúmulo (nem respostas dos pacotes), só fica pendente o +4 à espera de desafio (RUC-5).
  const hasAnswers = stacking || eclipse || supernova;
  if (!hasAnswers && !wildDrawFourChallenge) expect(phase.drawPenalty).toBe(0);
  if (!hasAnswers && phase.drawPenalty > 0) {
    expect(phase.drawPenalty).toBeGreaterThanOrEqual(DRAW_FOUR_AMOUNT);
  }
  // A escada do acúmulo é sempre o valor de uma carta de compra.
  if (phase.drawPenalty > 0) expect(DRAW_STEPS).toContain(phase.penaltyFloor);
  else expect(phase.penaltyFloor).toBe(0);
  checkEffects(state, phase);
  // A última jogada termina na carta do topo.
  if (phase.lastPlay !== null) expect(phase.lastPlay.cards.at(-1)).toEqual(topCard(state));
  if (phase.drawFourChallenge !== null) expect(phase.drawPenalty).toBeGreaterThan(0);
  if (phase.drawnCardId !== null) {
    expect(current?.hand.some((c) => c.id === phase.drawnCardId)).toBe(true);
  }
  // Quem espera a próxima mão não tem cartas.
  expect(
    state.players.filter((p) => p.status === 'waiting').every((p) => p.hand.length === 0),
  ).toBe(true);
}

/** Os efeitos dos pacotes: só dos pacotes ligados, com contadores válidos e privados. */
function checkEffects(state: UnoGameState, turn: UnoTurn): void {
  const seated = new Set(state.players.map((p) => p.id));
  const slots = new Set<string>();
  for (const effect of turn.effects) {
    const slot = `${effect.kind}:${subjectOf(effect) ?? 'mesa'}`;
    expect(slots.has(slot), `efeito repetido ${slot}`).toBe(false);
    slots.add(slot);
    if (effect.kind !== 'blackout') {
      expect(playersOf(effect).every((id) => seated.has(id))).toBe(true);
    }
    switch (effect.kind) {
      case 'frozen':
        expect(effect.turns).toBeGreaterThanOrEqual(1);
        expect(effect.turns).toBeLessThanOrEqual(FREEZE_TURNS);
        break;
      case 'satellite':
        expect(effect.turns).toBeGreaterThanOrEqual(1);
        expect(effect.turns).toBeLessThanOrEqual(SATELLITE_TURNS);
        break;
      case 'constellation':
        expect(effect.progress).toBeLessThan(CONSTELLATION_GOAL);
        break;
      case 'colorLock':
        // A Trava vale só para a vez de quem a recebeu.
        expect(effect.playerId).toBe(turn.currentId);
        break;
      default:
        break;
    }
  }
  // O Apagão esconde a cor de quem não o jogou; o Telescópio só aparece para quem espiou.
  const blackout = turn.effects.find((e) => e.kind === 'blackout');
  if (turn.miss !== null) expect(blackout).toBeDefined();
  const isSecret = blackout !== undefined || turn.effects.some((e) => e.kind === 'peek');
  if (!isSecret) return;
  for (const player of state.players) {
    const view = getUnoPlayerView(state, player.id).phase;
    if (view.kind !== 'turn') continue;
    if (blackout && blackout.ownerId !== player.id) expect(view.color).toBeNull();
    const isViewer = turn.effects.some((e) => e.kind === 'peek' && e.viewerId === player.id);
    if (!isViewer) expect(view.peek).toBeNull();
  }
}

/** Os efeitos na mesa vêm só dos pacotes ligados. */
function checkPackCards(state: UnoGameState): void {
  const { packs } = state.settings;
  const cards = [
    ...state.pile.drawPile,
    ...state.pile.discardPile,
    ...state.players.flatMap((p) => p.hand),
  ];
  for (const card of cards) {
    const pack = packOf(card.kind);
    if (pack !== null) expect(packs[pack]).toBe(true);
  }
}

function settingsFor(seed: number): SettingsOverrides {
  return {
    scoring: seed % 2 === 0 ? 'points' : 'singleHand',
    targetScore: 200,
    houseRules: {
      stacking: seed % 3 !== 0,
      drawUntilPlayable: seed % 4 < 2,
      jumpIn: seed % 5 < 3,
      sevenZero: seed % 2 === 1 || seed % 7 === 0,
      wildDrawFourChallenge: seed % 3 !== 1,
      mirror: seed % 4 !== 3,
      drawSequence: seed % 5 !== 1,
    },
    // Uma parte das partidas sem pacotes, outra com um ou dois e outra com os três.
    packs: {
      eclipse: seed % 3 === 0 || seed % 8 === 5,
      supernova: seed % 4 === 1 || seed % 8 === 5,
      orbit: seed % 5 === 2 || seed % 8 === 5,
    },
  };
}

/**
 * Migração (seção 4.4): um jogador conectado assume com a visão dele e os outros voltam,
 * cada um contando a mão que tinha (às vezes mentindo, com cartas que não eram dele).
 */
function migrate(state: UnoGameState, random: RandomSource, now: number): UnoGameState {
  const heir = pick(
    state.players.filter((p) => p.connected),
    random,
  );
  if (!heir) return state;
  let next = restoreUnoGame(getUnoPlayerView(state, heir.id), random);
  checkInvariants(next);
  for (const player of state.players.filter((p) => p.id !== heir.id && p.connected)) {
    const liar = random() < 0.3;
    const cardIds = liar
      ? state.pile.drawPile.slice(0, player.hand.length + 2).map((c) => c.id)
      : player.hand.map((c) => c.id);
    for (const action of [
      { type: 'restoreHand', playerId: player.id, cardIds },
      { type: 'setConnected', playerId: player.id, connected: true },
    ] as const) {
      const result = applyUnoAction(next, action, { now, random });
      if (result.ok) next = result.state;
      checkInvariants(next);
    }
  }
  return next;
}

describe('simulação de partidas', () => {
  it.each(Array.from({ length: 90 }, (_, i) => i + 1))(
    'semente %i: regras se mantêm e a partida termina',
    (seed) => {
      const random = createSeededRandom(seed);
      let state = lobbyWith(2 + (seed % 9), settingsFor(seed));
      let finished = false;

      for (let step = 0; step < MAX_STEPS && !finished; step++) {
        if (random() < 0.002) {
          state = migrate(state, random, step * STEP_MS);
          continue;
        }
        const action = nextAction(state, random, step);
        const result = applyUnoAction(state, action, { now: step * STEP_MS, random });
        if (result.ok) state = result.state;
        checkInvariants(state);
        if (step % PACK_CHECK_EVERY === 0) checkPackCards(state);
        finished = state.phase.kind === 'gameOver';
      }

      expect(finished).toBe(true);
    },
  );
});
