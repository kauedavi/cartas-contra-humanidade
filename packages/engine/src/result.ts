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
] as const;

export type GameError = (typeof GAME_ERRORS)[number];

export type ActionResult =
  | { readonly ok: true; readonly state: GameState }
  | { readonly ok: false; readonly error: GameError };

export const ok = (state: GameState): ActionResult => ({ ok: true, state });
export const fail = (error: GameError): ActionResult => ({ ok: false, error });
