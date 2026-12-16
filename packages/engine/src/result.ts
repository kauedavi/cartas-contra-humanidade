import { fail as refuse, ok as succeed, type Result } from '@cah/game-kit';
import type { GameState } from './state';

/** Motivos esperados para uma ação ser recusada (não são bugs; a interface pode explicá-los). */
export const GAME_ERRORS = [
  'wrong-phase',
  'player-not-found',
  'player-exists',
  'room-full',
  'invalid-name',
  'name-taken',
  'not-enough-players',
  'invalid-settings',
  'not-enough-cards',
  'not-a-participant',
  'czar-cannot-play',
  'already-submitted',
  'wrong-card-count',
  'duplicate-card',
  'card-not-in-hand',
  'not-czar',
  'nothing-to-reveal',
  'answers-not-revealed',
  'invalid-answer',
  'no-deadline',
  'deadline-not-reached',
  'not-a-voter',
  'already-voted',
  'own-answer',
  'rule-disabled',
  'not-enough-points',
  'must-play-first',
  'swap-on-cooldown',
  /** Sala de admin: a carta não existe ou já está na mão de alguém ou na mesa. */
  'card-unavailable',
] as const;

export type GameError = (typeof GAME_ERRORS)[number];

/** Resultado de uma ação no motor: o novo estado ou um `GameError`. */
export type ActionResult = Result<GameState, GameError>;

/** `ok`/`fail` do `@cah/game-kit` com os tipos deste jogo (um erro fora da lista não compila). */
export const ok = (state: GameState): ActionResult => succeed(state);
export const fail = (error: GameError): ActionResult => refuse(error);
