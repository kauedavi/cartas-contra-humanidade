import { isWild, type UnoCard, type UnoColor } from '@cah/engine-uno';

/** Nome e ícone de cada cor: a cor nunca aparece sozinha (acessibilidade, RUV-6). */
export const COLOR_INFO: Readonly<Record<UnoColor, { label: string; icon: string }>> = {
  cyan: { label: 'Ciano', icon: '💧' },
  pink: { label: 'Rosa', icon: '♥' },
  yellow: { label: 'Amarelo', icon: '☀' },
  purple: { label: 'Roxo', icon: '★' },
};

const KIND_NAME = {
  skip: 'Pular',
  reverse: 'Inverter',
  drawTwo: '+2',
  wild: 'Coringa',
  wildDrawFour: 'Coringa +4',
  deckSwap: 'Troca de Deck',
} as const;

/** Nome da carta para leitores de tela e dicas (ex.: "7 Rosa", "Pular Ciano", "Coringa +4"). */
export function cardLabel(card: UnoCard): string {
  if (isWild(card)) return KIND_NAME[card.kind];
  const name = card.kind === 'number' ? String(card.value) : KIND_NAME[card.kind];
  return `${name} ${COLOR_INFO[card.color].label}`;
}
