import type { Unsubscribe } from './transport';

/** Lista de ouvintes de um evento, com inscrição que devolve a função de cancelamento. */
export interface Emitter<Args extends unknown[]> {
  on(handler: (...args: Args) => void): Unsubscribe;
  emit(...args: Args): void;
  clear(): void;
}

export function createEmitter<Args extends unknown[]>(): Emitter<Args> {
  const handlers = new Set<(...args: Args) => void>();
  return {
    on(handler) {
      handlers.add(handler);
      return () => handlers.delete(handler);
    },
    emit(...args) {
      for (const handler of [...handlers]) handler(...args);
    },
    clear() {
      handlers.clear();
    },
  };
}
