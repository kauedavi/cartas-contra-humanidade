import {
  isWild,
  type UnoActionKind,
  type UnoCard,
  type UnoColor,
  type UnoWildKind,
} from '@cah/engine-uno';

/** Nome e ícone de cada cor: a cor nunca aparece sozinha (acessibilidade, RUV-6). */
export const COLOR_INFO: Readonly<Record<UnoColor, { label: string; icon: string }>> = {
  cyan: { label: 'Ciano', icon: '💧' },
  pink: { label: 'Rosa', icon: '♥' },
  yellow: { label: 'Amarelo', icon: '☀' },
  purple: { label: 'Roxo', icon: '★' },
};

/** Nome de cada carta com símbolo (base e pacotes da seção 2.7). */
export const KIND_NAME: Readonly<Record<UnoActionKind | UnoWildKind, string>> = {
  skip: 'Pular',
  reverse: 'Inverter',
  drawTwo: '+2',
  wild: 'Coringa',
  wildDrawFour: 'Coringa +4',
  deckSwap: 'Troca de Deck',
  // Eclipse
  reflect: 'Refletor',
  deflect: 'Desvio',
  nullify: 'Anular',
  heist: 'Assalto',
  gift: 'Presente de Grego',
  telescope: 'Telescópio',
  crosshair: 'Mira',
  echo: 'Eco',
  colorLock: 'Trava de Cor',
  // Supernova
  drawTen: '+10',
  drawSix: '+6',
  freeze: 'Congelar',
  meteorShower: 'Chuva de Meteoros',
  doubler: 'Dobro',
  blackHole: 'Buraco Negro',
  solarFlare: 'Erupção Solar',
  duel: 'Duelo',
  openHand: 'Mão Aberta',
  solarTax: 'Imposto Solar',
  // Órbita
  satellite: 'Satélite',
  orbitalShield: 'Escudo Orbital',
  gravity: 'Gravidade',
  risingSun: 'Sol Nascente',
  comet: 'Cometa',
  fullMoon: 'Lua Cheia',
  constellation: 'Constelação',
  solarBlackout: 'Apagão Solar',
};

/** O que cada carta faz, em uma frase (dicas da mão e catálogo da sala de admin). */
export const KIND_HINT: Readonly<Record<UnoActionKind | UnoWildKind, string>> = {
  skip: 'O próximo perde a vez.',
  reverse: 'Inverte o sentido do jogo.',
  drawTwo: 'O próximo compra 2 e perde a vez.',
  wild: 'Escolha a cor.',
  wildDrawFour: 'Escolha a cor; o próximo compra 4 e perde a vez.',
  deckSwap: 'Troque a sua mão inteira com quem você escolher.',
  reflect: 'Devolve o acúmulo para quem jogou a última carta de compra.',
  deflect: 'Passa o acúmulo para o próximo, sem somar nada.',
  nullify: 'Zera o acúmulo: ninguém compra.',
  heist: 'Pega 2 cartas aleatórias da mão do alvo.',
  gift: 'Dá 2 cartas suas, escolhidas por você, para o alvo.',
  telescope: 'Você vê a mão do alvo por 10 segundos.',
  crosshair: 'O alvo perde a próxima vez dele.',
  echo: 'Repete o efeito da carta que estava no topo.',
  colorLock: 'O próximo só pode jogar a cor escolhida (nem coringas valem).',
  drawTen: 'Escolha a cor; o próximo compra 10 e perde a vez.',
  drawSix: 'O próximo compra 6 e perde a vez.',
  freeze: 'O alvo perde as próximas 2 vezes.',
  meteorShower: 'Todos os outros compram 3.',
  doubler: 'Dobra o acúmulo pendente e passa adiante.',
  blackHole: 'Junta todas as mãos, embaralha e redistribui.',
  solarFlare: 'Descarta junto todos os números dessa cor da sua mão.',
  duel: 'Você e o alvo viram uma carta: quem tirar o número menor compra 5.',
  openHand: 'A mão do alvo fica visível para todos durante uma volta.',
  solarTax: 'Quem tem menos de 4 cartas compra até ficar com 4.',
  satellite: 'Nas 3 próximas vezes do alvo, cada carta de ação faz ele comprar 1.',
  orbitalShield: 'Bloqueia o próximo ataque contra você.',
  gravity: 'Durante uma volta, ninguém joga cartas sem cor.',
  risingSun: 'Durante uma volta, a cor escolhida entra sobre qualquer carta.',
  comet: 'O alvo compra 1 no começo de cada vez, até passar o Cometa adiante.',
  fullMoon: 'Durante uma volta, cada número combina com 9 menos ele.',
  constellation: 'Jogue esta cor nas suas 3 próximas vezes e todos os outros compram 2.',
  solarBlackout: 'A cor escolhida fica em segredo até alguém acertar uma jogada.',
};

/** Nome da carta para leitores de tela e dicas (ex.: "7 Rosa", "Pular Ciano", "Coringa +4"). */
export function cardLabel(card: UnoCard): string {
  if (isWild(card)) return KIND_NAME[card.kind];
  const name = card.kind === 'number' ? String(card.value) : KIND_NAME[card.kind];
  return `${name} ${COLOR_INFO[card.color].label}`;
}

/** O que a carta faz (números não têm efeito). */
export function cardHint(card: UnoCard): string | null {
  return card.kind === 'number' ? null : KIND_HINT[card.kind];
}
