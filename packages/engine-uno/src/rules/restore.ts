import { shuffle, type RandomSource } from '@cah/game-kit';
import { UNO_COLORS, type UnoCard, type UnoCardId, type UnoColor } from '../cards';
import { playersOf, type UnoEffect } from '../effects';
import { createUnoDeck } from '../packs';
import { findPlayer, isInHand, type PlayerId, type UnoPlayer } from '../players';
import { fail, ok, type UnoActionResult } from '../result';
import { DEFAULT_UNO_SETTINGS, isValidUnoSettings } from '../settings';
import {
  createUnoGame,
  hasHandInProgress,
  type ActionContext,
  type UnoGameState,
  type UnoTurn,
} from '../state';
import type { UnoPlayerView } from '../views';

type TurnView = Extract<UnoPlayerView['phase'], { kind: 'turn' }>;

/**
 * Migração de anfitrião (seção 4.4): monta a partida a partir da última visão de quem assumiu.
 * Jogadores, pontos, regras, topo, cor, sentido e de quem era a vez eram públicos; das mãos,
 * só a do novo anfitrião é conhecida.
 *
 * - O baralho é refeito: sai a mão conhecida e o topo; o resto vira um monte provisório
 *   (o descarte antigo se perde).
 * - Quem não voltou ainda recebe do monte a mesma quantidade de cartas que tinha (uma mão
 *   provisória); quando voltar, troca pela mão verdadeira (`restoreHand`).
 * - A mão fica pausada e a vez recomeça do zero quando houver 2 jogadores conectados.
 * - Os efeitos dos pacotes na mesa (seção 2.7.5) são remontados; o Telescópio, que tem tempo,
 *   se perde. A cor escondida do Apagão Solar, se quem assumiu não a conhecia, é sorteada.
 * - Fim de mão ou pausa: a próxima mão começa quando a turma voltar. Partida encerrada: lobby.
 */
export function restoreUnoGame(view: UnoPlayerView, random: RandomSource): UnoGameState {
  const settings = isValidUnoSettings(view.settings) ? view.settings : DEFAULT_UNO_SETTINGS;
  const base = createUnoGame(settings);
  const { phase } = view;
  const isInGame = phase.kind !== 'lobby' && phase.kind !== 'gameOver';
  const players = view.players.map((p): UnoPlayer => ({
    id: p.id,
    name: p.name,
    score: isInGame ? p.score : 0,
    hand: [],
    status: isInGame ? p.status : 'active',
    // Só quem assumiu está conectado agora; os outros voltam um a um.
    connected: p.id === view.playerId,
    calledLastCard: false,
  }));
  if (!isInGame) return { ...base, players };

  const between: UnoGameState = {
    ...base,
    players,
    handNumber: view.handNumber,
    lastHandWinnerId: phase.kind === 'handOver' ? phase.winnerId : null,
    phase: { kind: 'waitingForPlayers', paused: null },
  };
  if (phase.kind !== 'turn') return between;
  return restoreTurn(between, view, phase, random) ?? between;
}

/** Remonta a mão em andamento; `null` se a visão não bate com o baralho (aí começa outra). */
function restoreTurn(
  state: UnoGameState,
  view: UnoPlayerView,
  phase: TurnView,
  random: RandomSource,
): UnoGameState | null {
  const deck = createUnoDeck(state.settings.packs);
  const top = deck.find((card) => card.id === phase.topCard.id);
  if (!top) return null;

  const ownHand = cardsFrom(
    deck.filter((card) => card.id !== top.id),
    view.hand.map((card) => card.id),
  );
  const ownIds = new Set(ownHand.map((card) => card.id));
  let drawPile = shuffle(
    deck.filter((card) => !ownIds.has(card.id) && card.id !== top.id),
    random,
  );
  const handSizeOf = new Map(view.players.map((p) => [p.id, p.handSize]));
  const players = state.players.map((player): UnoPlayer => {
    if (player.id === view.playerId) return { ...player, hand: ownHand };
    if (!isInHand(player)) return player;
    const count = handSizeOf.get(player.id) ?? 0;
    const hand = drawPile.slice(0, count);
    drawPile = drawPile.slice(count);
    return { ...player, hand };
  });

  const paused: UnoTurn = {
    kind: 'turn',
    currentId: phase.currentId,
    direction: phase.direction,
    color: phase.color ?? pickColor(random),
    deadline: null,
    drawnCardId: null,
    drawPenalty: phase.drawPenalty,
    penaltyFloor: phase.penaltyFloor,
    penaltyFrom: phase.penaltyFrom,
    lastCardRisk: null,
    // Ninguém sabe se o +4 era legal: o desafio pendente se perde.
    drawFourChallenge: null,
    // O descarte antigo se perde: da última jogada, sobra só o topo.
    lastPlay: phase.lastPlay ? { playedBy: phase.lastPlay.playedBy, cards: [top] } : null,
    topEffect: phase.topEffect,
    effects: restoreEffects(phase, state.players),
    miss: null,
  };
  return {
    ...state,
    players,
    pile: { drawPile, discardPile: [top] },
    phase: { kind: 'waitingForPlayers', paused },
    placeholderHands: players.filter((p) => p.id !== view.playerId && isInHand(p)).map((p) => p.id),
  };
}

function pickColor(random: RandomSource): UnoColor {
  return UNO_COLORS[Math.floor(random() * UNO_COLORS.length)] ?? 'cyan';
}

/**
 * Os efeitos públicos voltam para a mesa, se quem eles mencionam ainda está nela (o Apagão
 * continua mesmo sem quem o jogou). A Constelação de quem tem a vez conta a vez que recomeça.
 */
function restoreEffects(phase: TurnView, players: readonly UnoPlayer[]): readonly UnoEffect[] {
  const seated = new Set(players.map((p) => p.id));
  const isGone = (effect: UnoEffect) =>
    effect.kind !== 'blackout' && playersOf(effect).some((id) => !seated.has(id));
  return phase.effects.flatMap((effect): UnoEffect[] => {
    if (isGone(effect)) return [];
    if (effect.kind !== 'constellation') return [effect];
    return [{ ...effect, isAwaiting: effect.playerId === phase.currentId }];
  });
}

/**
 * Quem volta depois da migração conta qual era a mão. Só vale uma vez, para quem ainda está
 * com a mão provisória. Valem as cartas que estão no monte, na mão provisória dele ou na mão
 * provisória de quem ainda não voltou (essa recebe outra carta do monte no lugar); nunca a
 * de quem já está jogando de verdade. No máximo a quantidade que ele tinha; o que faltar é
 * completado com cartas do monte.
 */
export function restoreHand(
  state: UnoGameState,
  playerId: PlayerId,
  cardIds: readonly UnoCardId[],
  ctx: ActionContext,
): UnoActionResult {
  const player = findPlayer(state.players, playerId);
  if (!player) return fail('player-not-found');
  const isPlaceholder = state.placeholderHands.includes(playerId);
  if (!isPlaceholder || !hasHandInProgress(state) || !isInHand(player)) return ok(state);

  const others = state.players.filter(
    (p) => p.id !== playerId && state.placeholderHands.includes(p.id),
  );
  const count = player.hand.length;
  const pool = [...state.pile.drawPile, ...player.hand, ...others.flatMap((p) => p.hand)];
  const claimed = cardsFrom(pool, cardIds).slice(0, count);
  const claimedIds = new Set(claimed.map((card) => card.id));
  const isFree = (card: UnoCard) => !claimedIds.has(card.id);
  let rest = shuffle([...state.pile.drawPile, ...player.hand].filter(isFree), ctx.random);
  const take = (amount: number) => {
    const taken = rest.slice(0, amount);
    rest = rest.slice(amount);
    return taken;
  };

  const ownHand = [...claimed, ...take(count - claimed.length)];
  const players = state.players.map((p): UnoPlayer => {
    if (p.id === playerId) return { ...p, hand: ownHand };
    if (!others.includes(p)) return p;
    const kept = p.hand.filter(isFree);
    return { ...p, hand: [...kept, ...take(p.hand.length - kept.length)] };
  });

  return ok({
    ...state,
    players,
    pile: { ...state.pile, drawPile: rest },
    placeholderHands: state.placeholderHands.filter((id) => id !== playerId),
  });
}

/** As cartas de `pool` com esses ids, sem repetir e na ordem pedida. */
function cardsFrom(pool: readonly UnoCard[], ids: readonly UnoCardId[]): readonly UnoCard[] {
  const byId = new Map(pool.map((card) => [card.id, card]));
  return [...new Set(ids)].flatMap((id) => {
    const card = byId.get(id);
    return card ? [card] : [];
  });
}
