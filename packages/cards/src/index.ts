import type { Deck } from '@cah/engine';
import bilionariosMalvados from '../data/bilionarios-malvados.json';
import brBase from '../data/br-base.json';
import brilhaNoEscuro from '../data/brilha-no-escuro.json';
import caixaAbsurda from '../data/caixa-absurda.json';
import caixaAzul from '../data/caixa-azul.json';
import caixaSuper from '../data/caixa-super.json';
import caixaVermelha from '../data/caixa-vermelha.json';
import edicao100Anos from '../data/edicao-100-anos.json';
import pacoteBichano from '../data/pacote-bichano.json';
import pacoteCiencia2 from '../data/pacote-ciencia-2.json';
import pacoteTerror from '../data/pacote-terror.json';

/**
 * Baralho base em português (pentalpha/Cards-Against-Humanity-BR).
 * O `as Deck` é seguro porque o JSON é gerado pelo script de importação, e o teste
 * `decks.test.ts` verifica a integridade (o TypeScript infere `pick` como `number`, não `1 | 2 | 3`).
 */
export const BR_BASE_DECK = brBase as Deck;

/**
 * Pacotes oficiais traduzidos e adaptados (`sources/pacotes-oficiais`).
 * O `as Deck` é seguro pelo mesmo motivo do baralho base.
 */
export const OFFICIAL_PACKS: readonly Deck[] = [
  caixaVermelha as Deck,
  caixaAzul as Deck,
  caixaAbsurda as Deck,
  caixaSuper as Deck,
  brilhaNoEscuro as Deck,
  bilionariosMalvados as Deck,
  pacoteCiencia2 as Deck,
  edicao100Anos as Deck,
  pacoteBichano as Deck,
  pacoteTerror as Deck,
];

/** Todos os pacotes disponíveis, na ordem em que aparecem nas configurações. */
export const DECKS: readonly Deck[] = [BR_BASE_DECK, ...OFFICIAL_PACKS];

/** Pacote indicado nas configurações como "recomendado": o baralho base brasileiro. */
export const RECOMMENDED_DECK_ID = BR_BASE_DECK.id;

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
