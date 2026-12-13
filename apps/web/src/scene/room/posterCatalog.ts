/**
 * Pôsteres paródia do quarto (RV-05): jogos e filmes inventados.
 * Para trocar ou criar um, basta editar esta lista: o desenho sai sozinho.
 * Use emojis antigos (o Windows 10 não mostra os mais novos).
 */
export interface Poster {
  readonly id: string;
  readonly title: string;
  readonly tagline: string;
  /** Desenho grande no meio do pôster. */
  readonly emoji: string;
  /** Degradê do fundo (de cima para baixo). */
  readonly colors: readonly [string, string];
  /** Cor do título. */
  readonly ink: string;
}

export const POSTERS: readonly Poster[] = [
  {
    id: 'boleto',
    title: 'CHAMADO DO BOLETO',
    tagline: 'Agora com juros em tempo real',
    emoji: '💸',
    colors: ['#1d3b2a', '#0a140e'],
    ink: '#9cff57',
  },
  {
    id: 'sofa',
    title: 'A LENDA DO SOFÁ',
    tagline: 'Um herói que nunca levanta',
    emoji: '🛋',
    colors: ['#3d2a7a', '#140c2e'],
    ink: '#ffd36b',
  },
  {
    id: 'sindico',
    title: 'RESIDENTE DO MAL',
    tagline: 'Sobreviva à reunião de condomínio',
    emoji: '💀',
    colors: ['#6b0f0f', '#1a0404'],
    ink: '#ffffff',
  },
  {
    id: 'pizza',
    title: 'PIZZA FRIA 3',
    tagline: 'Desta vez é pessoal',
    emoji: '🍕',
    colors: ['#ff8a00', '#7a1f00'],
    ink: '#fff3c4',
  },
  {
    id: 'familia',
    title: 'INVASORES DO GRUPO DA FAMÍLIA',
    tagline: 'Bom dia com imagem de flor',
    emoji: '👾',
    colors: ['#0f2d5c', '#050b1a'],
    ink: '#7fd6ff',
  },
  {
    id: 'louca',
    title: 'O ÚLTIMO A LAVAR A LOUÇA',
    tagline: 'Ninguém vai sobreviver',
    emoji: '🍽',
    colors: ['#4a4a4a', '#121212'],
    ink: '#ff6b6b',
  },
];

/** Pôster pelo id (bug do programador se não existir). */
export function posterById(id: string): Poster {
  const poster = POSTERS.find((item) => item.id === id);
  if (!poster) throw new Error(`Pôster desconhecido: ${id}`);
  return poster;
}
