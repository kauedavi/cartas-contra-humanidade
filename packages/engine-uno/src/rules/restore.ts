import { shuffle, type RandomSource } from '@cah/game-kit';
import { createUnoDeck, type UnoCard, type UnoCardId } from '../cards';
import { findPlayer, isInHand, updatePlayer, type PlayerId, type UnoPlayer } from '../players';
import { fail, ok, type UnoActionResult } from '../result';
import { DEFAULT_UNO_SETTINGS, isValidUnoSettings } from '../settings';
import { createUnoGame, type ActionContext, type UnoGameState, type UnoTurn } from '../state';
import type { UnoPlayerView } from '../views';

type TurnView = Extract<UnoPlayerView['phase'], { kind: 'turn' }>;

/**
 * Migração de anfitrião (seção 4.4): monta a partida a partir da última visão de quem assumiu.
 * Jogadores, pontos, regras, topo, cor, sentido e de quem era a vez eram públicos; das mãos,
 * só a do novo anfitrião é conhecida.
 *
 * - O baralho é refeito: sai a mão conhecida e o topo; o resto vira um monte provisório
 *   (o descarte antigo se perde).
 * - Quem não voltou ainda recebe do monte a mesma quantidade de cartas que tinha; quando
 *   voltar, troca pela mão verdadeira (`restoreHand`).
 * - A mão fica pausada e a vez recomeça do zero quando houver 2 jogadores conectados.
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
  const deck = createUnoDeck();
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
    color: phase.color,
    deadline: null,
    drawnCardId: null,
    drawPenalty: phase.drawPenalty,
    lastCardRisk: null,
    // Ninguém sabe se o +4 era legal: o desafio pendente se perde.
    drawFourChallenge: null,
  };
  return {
    ...state,
    players,
    pile: { drawPile, discardPile: [top] },
    phase: { kind: 'waitingForPlayers', paused },
  };
}

/**
 * Quem volta depois da migração conta qual era a mão. Só valem cartas que estão no monte ou
 * na mão provisória dele (ninguém pega a carta de outro jogador) e no máximo a quantidade que
 * ele tinha; o que faltar é completado com cartas do monte.
 */
export function restoreHand(
  state: UnoGameState,
  playerId: PlayerId,
  cardIds: readonly UnoCardId[],
  ctx: ActionContext,
): UnoActionResult {
  const player = findPlayer(state.players, playerId);
  if (!player) return fail('player-not-found');
  if (!hasHandInProgress(state) || !isInHand(player)) return ok(state);

  const count = player.hand.length;
  const pool = [...state.pile.drawPile, ...player.hand];
  const claimed = cardsFrom(pool, cardIds).slice(0, count);
  const claimedIds = new Set(claimed.map((card) => card.id));
  const rest = shuffle(
    pool.filter((card) => !claimedIds.has(card.id)),
    ctx.random,
  );
  const missing = count - claimed.length;

  return ok({
    ...state,
    pile: { ...state.pile, drawPile: rest.slice(missing) },
    players: updatePlayer(state.players, playerId, (p) => ({
      ...p,
      hand: [...claimed, ...rest.slice(0, missing)],
    })),
  });
}

function hasHandInProgress(state: UnoGameState): boolean {
  const { phase } = state;
  return phase.kind === 'turn' || (phase.kind === 'waitingForPlayers' && phase.paused !== null);
}

/** As cartas de `pool` com esses ids, sem repetir e na ordem pedida. */
function cardsFrom(pool: readonly UnoCard[], ids: readonly UnoCardId[]): readonly UnoCard[] {
  const byId = new Map(pool.map((card) => [card.id, card]));
  return [...new Set(ids)].flatMap((id) => {
    const card = byId.get(id);
    return card ? [card] : [];
  });
}
