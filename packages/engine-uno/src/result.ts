import { fail as refuse, ok as succeed, type Result } from '@cah/game-kit';
import type { UnoGameState } from './state';

/** Motivos esperados para uma ação ser recusada (não são bugs; a interface pode explicá-los). */
export const UNO_ERRORS = [
  'wrong-phase',
  'player-not-found',
  'player-exists',
  'room-full',
  'invalid-name',
  'name-taken',
  'not-enough-players',
  'invalid-settings',
  'not-your-turn',
  'card-not-in-hand',
  'card-not-playable',
  'color-required',
  'color-not-allowed',
  'already-drew',
  'must-draw-first',
  'only-drawn-card',
  'penalty-pending',
  'cannot-call-yet',
  'nothing-to-catch',
  'target-required',
  'target-not-allowed',
  'invalid-target',
  'nothing-to-challenge',
  'chain-not-allowed',
  'no-deadline',
  'deadline-not-reached',
  /** Presente de Grego: as cartas dadas não valem (quantidade ou cartas fora da mão). */
  'invalid-gift',
  /** Trava de Cor: só vale a cor travada (nem coringas). */
  'color-locked',
  /** Gravidade: ninguém joga cartas sem cor. */
  'gravity-active',
  /** Sala de admin: a carta não existe ou todas as cópias dela estão nas mãos ou no topo. */
  'card-unavailable',
] as const;

export type UnoError = (typeof UNO_ERRORS)[number];

/** Resultado de uma ação no motor: o novo estado ou um `UnoError`. */
export type UnoActionResult = Result<UnoGameState, UnoError>;

/** `ok`/`fail` do `@cah/game-kit` com os tipos deste jogo (um erro fora da lista não compila). */
export const ok = (state: UnoGameState): UnoActionResult => succeed(state);
export const fail = (error: UnoError): UnoActionResult => refuse(error);
