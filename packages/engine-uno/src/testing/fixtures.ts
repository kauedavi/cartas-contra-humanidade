/**
 * Utilitários para os testes do motor do SUN. Não são exportados pelo pacote.
 */
import { createSeededRandom } from '@cah/game-kit';
import { expect } from 'vitest';
import type { UnoAction } from '../actions';
import { createUnoDeck, isWild, type UnoCard, type UnoColor } from '../cards';
import { applyUnoAction } from '../game';
import { createPlayer, type PlayerId } from '../players';
import type { UnoError } from '../result';
import {
  DEFAULT_UNO_SETTINGS,
  deadlineFrom,
  type UnoHouseRules,
  type UnoSettings,
} from '../settings';
import {
  createUnoGame,
  type ActionContext,
  type UnoDirection,
  type UnoGameState,
  type UnoTurn,
} from '../state';

const DECK = createUnoDeck();

export function ctx(now = 0, seed = 1): ActionContext {
  return { now, random: createSeededRandom(seed) };
}

/** Aplica a ação e falha o teste se ela for recusada. */
export function act(state: UnoGameState, action: UnoAction, context = ctx()): UnoGameState {
  const result = applyUnoAction(state, action, context);
  if (!result.ok) throw new Error(`Ação ${action.type} recusada: ${result.error}`);
  return result.state;
}

/** Garante que a ação é recusada com o erro esperado. */
export function expectError(
  state: UnoGameState,
  action: UnoAction,
  error: UnoError,
  context = ctx(),
): void {
  expect(applyUnoAction(state, action, context)).toEqual({ ok: false, error });
}

/** A carta do baralho com este id (ex.: `pink-7-a`). */
export function card(id: string): UnoCard {
  const found = DECK.find((c) => c.id === id);
  if (!found) throw new Error(`Carta ${id} não existe`);
  return found;
}

/** Regras para um teste: as que faltarem (inclusive nas regras da casa) ficam com o padrão. */
export type SettingsOverrides = Omit<Partial<UnoSettings>, 'houseRules'> & {
  readonly houseRules?: Partial<UnoHouseRules>;
};

export function settingsWith(overrides: SettingsOverrides = {}): UnoSettings {
  return {
    ...DEFAULT_UNO_SETTINGS,
    ...overrides,
    houseRules: { ...DEFAULT_UNO_SETTINGS.houseRules, ...overrides.houseRules },
  };
}

export const playerIds = (count: number): PlayerId[] =>
  Array.from({ length: count }, (_, i) => `p${i + 1}`);

export function lobbyWith(count: number, settings: SettingsOverrides = {}): UnoGameState {
  const initial = createUnoGame(settingsWith(settings));
  return playerIds(count).reduce(
    (state, id, i) => act(state, { type: 'addPlayer', playerId: id, name: `Jogador ${i + 1}` }),
    initial,
  );
}

export function startedGame(
  count: number,
  settings: SettingsOverrides = {},
  context = ctx(),
): UnoGameState {
  return act(lobbyWith(count, settings), { type: 'startGame' }, context);
}

export interface RigOptions {
  /** Mão de cada jogador (p1, p2...), em ids de carta. */
  readonly hands: readonly (readonly string[])[];
  readonly top: string;
  /** Cor atual; obrigatória quando o topo é coringa. */
  readonly color?: UnoColor;
  readonly current?: PlayerId;
  readonly direction?: UnoDirection;
  readonly drawPenalty?: number;
  /** Primeiras cartas do monte, na ordem em que serão compradas. */
  readonly drawPile?: readonly string[];
  readonly settings?: SettingsOverrides;
}

/**
 * Monta uma mão em andamento com as cartas escolhidas, para testar uma regra de forma
 * previsível. O resto do baralho vai para o fim do monte (as 110 cartas continuam lá).
 */
export function rigged(options: RigOptions): UnoGameState {
  const drawPile = options.drawPile ?? [];
  const used = new Set([...options.hands.flat(), options.top, ...drawPile]);
  const rest = DECK.filter((c) => !used.has(c.id));
  const top = card(options.top);
  const color = options.color ?? (isWild(top) ? undefined : top.color);
  if (color === undefined) throw new Error('Topo coringa exige a cor atual');
  const settings = settingsWith(options.settings);

  return {
    ...createUnoGame(settings),
    players: options.hands.map((hand, i) => ({
      ...createPlayer(`p${i + 1}`, `Jogador ${i + 1}`, 'active'),
      hand: hand.map(card),
    })),
    pile: { drawPile: [...drawPile.map(card), ...rest], discardPile: [top] },
    handNumber: 1,
    phase: {
      kind: 'turn',
      currentId: options.current ?? 'p1',
      direction: options.direction ?? 1,
      color,
      deadline: deadlineFrom(0, settings.turnSeconds),
      drawnCardId: null,
      drawPenalty: options.drawPenalty ?? 0,
      lastCardRisk: null,
      drawFourChallenge: null,
      lastPlay: null,
    },
  };
}

/** A vez atual (falha se a partida não estiver numa vez). */
export function turnOf(state: UnoGameState): UnoTurn {
  if (state.phase.kind !== 'turn') throw new Error(`Fase ${state.phase.kind} não é uma vez`);
  return state.phase;
}

export function handOf(state: UnoGameState, playerId: PlayerId): readonly UnoCard[] {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) throw new Error(`Jogador ${playerId} não existe`);
  return player.hand;
}

export const handIds = (state: UnoGameState, playerId: PlayerId): string[] =>
  handOf(state, playerId).map((c) => c.id);

export const topId = (state: UnoGameState): string | undefined => state.pile.discardPile.at(-1)?.id;

/** Confere que nenhuma carta foi duplicada e devolve quantas existem (mãos + monte + descarte). */
export function countCards(state: UnoGameState): number {
  const ids = [
    ...state.pile.drawPile,
    ...state.pile.discardPile,
    ...state.players.flatMap((p) => p.hand),
  ].map((c) => c.id);
  expect(new Set(ids).size, 'carta duplicada').toBe(ids.length);
  return ids.length;
}
