import type { RandomSource } from './random';

/**
 * Resultado de uma ação num motor de jogo: o novo estado (`ok`) ou o motivo esperado da
 * recusa (`error`). Cada motor usa com os próprios tipos de estado e de erro.
 */
export type Result<S, E> =
  { readonly ok: true; readonly state: S } | { readonly ok: false; readonly error: E };

/** Ação aceita: devolve o novo estado. */
export const ok = <S>(state: S): { readonly ok: true; readonly state: S } => ({ ok: true, state });

/** Ação recusada por um motivo esperado (não é bug; a interface pode explicá-lo). */
export const fail = <E>(error: E): { readonly ok: false; readonly error: E } => ({
  ok: false,
  error,
});

/** Dependências externas de uma ação: relógio e aleatoriedade (mantêm o motor puro). */
export interface ActionContext {
  /** Horário atual em milissegundos (relógio do anfitrião). */
  readonly now: number;
  readonly random: RandomSource;
}
