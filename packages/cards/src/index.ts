import type { Deck } from '@cah/engine';
import brBase from '../data/br-base.json';

/**
 * Baralho base em português (pentalpha/Cards-Against-Humanity-BR).
 * O `as Deck` é seguro porque o JSON é gerado pelo script de importação, e o teste
 * `decks.test.ts` verifica a integridade (o TypeScript infere `pick` como `number`, não `1 | 2 | 3`).
 */
export const BR_BASE_DECK = brBase as Deck;

/** Todos os baralhos disponíveis. Pacotes extras entram aqui no futuro. */
export const DECKS: readonly Deck[] = [BR_BASE_DECK];

export const CARD_CREDITS = {
  game: 'Cards Against Humanity — cardsagainsthumanity.com',
  translation:
    'pentalpha/Cards-Against-Humanity-BR — github.com/pentalpha/Cards-Against-Humanity-BR',
  license: 'Creative Commons BY-NC-SA 2.0',
} as const;
