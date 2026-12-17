/**
 * Números das regras dos pacotes de cartas (seção 2.7). Ficam juntos para o motor, a interface
 * e os testes usarem os mesmos valores.
 */

/** Teto do acúmulo de compras (2.7.3): nem o Dobro nem a escada esvaziam o monte. */
export const MAX_DRAW_PENALTY = 40;

/** Cartas que o Assalto pega do alvo (no máximo `cartas do alvo − 1`). */
export const HEIST_SIZE = 2;
/** Cartas que o Presente de Grego dá ao alvo (no máximo `suas cartas − 1`). */
export const GIFT_SIZE = 2;
/** Por quanto tempo o Telescópio mostra a mão do alvo, em milissegundos. */
export const TELESCOPE_MS = 10_000;

/** Vezes que o Congelar tira do alvo (congelar de novo renova, não soma). */
export const FREEZE_TURNS = 2;
/** Cartas que cada um dos outros compra na Chuva de Meteoros. */
export const METEOR_DRAW = 3;
/** Cartas que compra quem tira o número menor no Duelo. */
export const DUEL_PENALTY = 5;
/** O Imposto Solar completa até este tamanho a mão de quem tem menos. */
export const SOLAR_TAX_HAND = 4;

/** Vezes do alvo que o Satélite vigia. */
export const SATELLITE_TURNS = 3;
/** Cartas que o Cometa faz comprar no começo de cada vez de quem o segura. */
export const COMET_DRAW = 1;
/** Pontos extras que quem fica com o Cometa no fim da mão dá ao vencedor (modo Pontos). */
export const COMET_BONUS = 20;
/** Vezes seguidas jogando a cor da Constelação para cumprir a missão. */
export const CONSTELLATION_GOAL = 3;
/** Cartas que cada um dos outros compra quando a Constelação se cumpre. */
export const CONSTELLATION_DRAW = 2;
/** Cartas que compra quem tenta uma carta que não combina durante o Apagão Solar. */
export const BLACKOUT_MISS_PENALTY = 2;
