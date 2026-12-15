import type { CardId, Deck, WhiteCard } from '../cards';
import { areKnownDecks, hasEnoughCards, libraryOf, selectDecks } from '../decks';
import { createPile, shuffle, type RandomSource } from '@cah/game-kit';
import { findPlayer, updatePlayer, type Player, type PlayerId } from '../players';
import { fail, ok, type ActionResult } from '../result';
import { HAND_SIZE, type GameSettings } from '../settings';
import { activeLibrary, createGame, type ActionContext, type GameState } from '../state';
import type { PhaseView, PlayerView } from '../views';

/**
 * Migração de anfitrião (RF-07): monta uma partida nova a partir da última visão
 * de quem assumiu o controle. Placar, jogadores e regras eram públicos; das mãos,
 * só a do novo anfitrião é conhecida (as outras chegam depois, com `restoreHand`).
 *
 * O baralho é refeito com todas as cartas menos a mão conhecida, e a rodada
 * em andamento recomeça (a partida fica esperando os jogadores voltarem).
 * Uma partida que tinha acabado volta para o lobby.
 */
export function restoreGame(
  decks: readonly Deck[],
  view: PlayerView,
  random: RandomSource,
): GameState {
  const base = createGame(decks, withUsableDecks(decks, view.settings));
  const isInGame = view.phase.kind !== 'lobby' && view.phase.kind !== 'gameOver';
  const players = view.players.map((p): Player => ({
    id: p.id,
    name: p.name,
    score: isInGame ? p.score : 0,
    hand: [],
    status: isInGame ? p.status : 'active',
    lastHandSwapRound: isInGame ? p.lastHandSwapRound : null,
    // Só quem assumiu está conectado agora; os outros voltam um a um.
    connected: p.id === view.playerId,
  }));
  if (!isInGame) return { ...base, players };

  // A mão pode ter cartas de qualquer pacote; os montes usam só os pacotes ativos.
  const ownHand = cardsFrom(
    libraryOf(decks).white,
    view.hand.map((card) => card.id),
  );
  const library = activeLibrary(base);
  const inHand = new Set(ownHand.map((card) => card.id));
  return {
    ...base,
    players: updatePlayer(players, view.playerId, (p) => ({ ...p, hand: ownHand })),
    phase: { kind: 'waitingForPlayers' },
    black: createPile(library.black, random),
    white: createPile(
      library.white.filter((card) => !inHand.has(card.id)),
      random,
    ),
    ...roundInfoOf(view.phase),
  };
}

/**
 * Devolve ao jogador a mão que ele tinha antes da migração. Só valem cartas que estão no monte
 * ou na mão dele (ninguém consegue "pegar" a carta de outro jogador). Se ele já tinha recebido
 * cartas novas, elas voltam para o monte, e o que faltar é completado com compras.
 */
export function restoreHand(
  state: GameState,
  playerId: PlayerId,
  cardIds: readonly CardId[],
  ctx: ActionContext,
): ActionResult {
  const player = findPlayer(state.players, playerId);
  if (!player) return fail('player-not-found');
  if (state.phase.kind === 'lobby') return ok(state);

  // As cartas recebidas depois da migração voltam para o monte antes de escolher.
  const pool = [...state.white.drawPile, ...player.hand];
  const claimed = cardsFrom(pool, cardIds.slice(0, HAND_SIZE));
  const claimedIds = new Set(claimed.map((card) => card.id));
  const drawPile = shuffle(
    pool.filter((card) => !claimedIds.has(card.id)),
    ctx.random,
  );
  const missing = Math.max(0, player.hand.length - claimed.length);

  return ok({
    ...state,
    white: { ...state.white, drawPile: drawPile.slice(missing) },
    players: updatePlayer(state.players, playerId, (p) => ({
      ...p,
      hand: [...claimed, ...drawPile.slice(0, missing)],
    })),
  });
}

/**
 * Garante que a seleção de pacotes recebida funciona com os pacotes deste navegador.
 * Se não funcionar (pacote desconhecido ou cartas de menos), volta a usar todos.
 */
function withUsableDecks(decks: readonly Deck[], settings: GameSettings): GameSettings {
  const { excludedDeckIds } = settings;
  const isUsable =
    areKnownDecks(decks, excludedDeckIds) &&
    hasEnoughCards(libraryOf(selectDecks(decks, excludedDeckIds)));
  return isUsable ? settings : { ...settings, excludedDeckIds: [] };
}

/** As cartas de `pool` com esses ids, sem repetir e na ordem pedida. */
function cardsFrom(pool: readonly WhiteCard[], ids: readonly CardId[]): readonly WhiteCard[] {
  const byId = new Map(pool.map((card) => [card.id, card]));
  return [...new Set(ids)].flatMap((id) => {
    const card = byId.get(id);
    return card ? [card] : [];
  });
}

/** Número da última rodada e quem foi o Czar e o vencedor, para o rodízio continuar. */
function roundInfoOf(
  phase: PhaseView,
): Pick<GameState, 'roundNumber' | 'lastCzarId' | 'lastRoundWinnerId'> {
  switch (phase.kind) {
    case 'playing':
    case 'judging':
      return { roundNumber: phase.roundNumber, lastCzarId: phase.czarId, lastRoundWinnerId: null };
    case 'roundOver':
    case 'gameOver':
      return {
        roundNumber: phase.result.roundNumber,
        lastCzarId: phase.result.czarId,
        lastRoundWinnerId: phase.result.winnerId,
      };
    case 'lobby':
    case 'waitingForPlayers':
      return { roundNumber: 0, lastCzarId: null, lastRoundWinnerId: null };
  }
}
