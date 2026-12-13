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

/** Uma obra ou licença citada nos créditos: nome para exibir e endereço oficial. */
export interface CreditLink {
  readonly name: string;
  readonly url: string;
}

/** Origem e licença das cartas, exibidas na tela de créditos (RD-04). */
export const CARD_CREDITS: {
  readonly game: CreditLink;
  readonly translation: CreditLink;
  readonly license: CreditLink;
} = {
  game: { name: 'Cards Against Humanity', url: 'https://cardsagainsthumanity.com' },
  translation: {
    name: 'pentalpha/Cards-Against-Humanity-BR',
    url: 'https://github.com/pentalpha/Cards-Against-Humanity-BR',
  },
  license: {
    name: 'Creative Commons BY-NC-SA 2.0',
    url: 'https://creativecommons.org/licenses/by-nc-sa/2.0/',
  },
};
