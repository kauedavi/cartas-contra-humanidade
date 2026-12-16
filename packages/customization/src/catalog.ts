/**
 * Catálogo de itens de personalização.
 *
 * Aqui ficam apenas os DADOS (id + nome exibido). O desenho 3D de cada item
 * fica no front-end (apps/web/src/features/avatar), registrado pelo mesmo `id`.
 * Para adicionar um item: inclua aqui e crie o componente 3D correspondente.
 */

export interface CatalogItem<Id extends string = string> {
  readonly id: Id;
  readonly label: string;
}

export const EXPRESSIONS = [
  { id: 'neutral', label: 'Neutro' },
  { id: 'happy', label: 'Feliz' },
  { id: 'laughing', label: 'Rindo' },
  { id: 'crying-laughing', label: 'Chorando de rir' },
  { id: 'smirk', label: 'Sorriso malicioso' },
  { id: 'in-love', label: 'Apaixonado' },
  { id: 'angry', label: 'Bravo' },
  { id: 'furious', label: 'Furioso' },
  { id: 'shocked', label: 'Chocado' },
  { id: 'desperate', label: 'Desesperado' },
  { id: 'disgusted', label: 'Enojado' },
  { id: 'sad', label: 'Triste' },
  { id: 'crying', label: 'Chorando' },
  { id: 'bored', label: 'Entediado' },
  { id: 'sleepy', label: 'Com sono' },
  { id: 'suspicious', label: 'Desconfiado' },
  { id: 'smug', label: 'Convencido' },
  { id: 'blushing', label: 'Envergonhado' },
  { id: 'dead', label: 'Morto' },
  { id: 'confused', label: 'Confuso' },
  { id: 'starstruck', label: 'Estrelas nos olhos' },
] as const satisfies readonly CatalogItem[];

export const HATS = [
  { id: 'none', label: 'Nenhum' },
  { id: 'top-hat', label: 'Cartola' },
  { id: 'cap', label: 'Boné' },
  { id: 'cap-backwards', label: 'Boné para trás' },
  { id: 'crown', label: 'Coroa' },
  { id: 'wizard', label: 'Chapéu de bruxo' },
  { id: 'cowboy', label: 'Cowboy' },
  { id: 'pirate', label: 'Pirata' },
  { id: 'viking', label: 'Viking' },
  { id: 'chef', label: 'Chef' },
  { id: 'party', label: 'Chapéu de festa' },
  { id: 'traffic-cone', label: 'Cone de trânsito' },
  { id: 'hard-hat', label: 'Capacete de obra' },
  { id: 'tinfoil', label: 'Papel alumínio' },
  { id: 'sombrero', label: 'Sombrero' },
  { id: 'santa', label: 'Gorro de Papai Noel' },
  { id: 'shower-cap', label: 'Touca de banho' },
  { id: 'unicorn', label: 'Tiara de unicórnio' },
  { id: 'halo', label: 'Auréola' },
  { id: 'devil-horns', label: 'Chifres de diabo' },
  { id: 'pan', label: 'Panela' },
  { id: 'pizza-box', label: 'Caixa de pizza' },
] as const satisfies readonly CatalogItem[];

export const FACE_ACCESSORIES = [
  { id: 'none', label: 'Nenhum' },
  { id: 'mustache-classic', label: 'Bigode clássico' },
  { id: 'mustache-handlebar', label: 'Bigode guidão' },
  { id: 'mustache-pencil', label: 'Bigode fino' },
  { id: 'beard', label: 'Barba' },
  { id: 'monocle', label: 'Monóculo' },
  { id: 'binoculars', label: 'Binóculo' },
  { id: 'sunglasses', label: 'Óculos escuros' },
  { id: 'nerd-glasses', label: 'Óculos nerd' },
  { id: 'heart-glasses', label: 'Óculos de coração' },
  { id: '3d-glasses', label: 'Óculos 3D' },
  { id: 'clown-nose', label: 'Nariz de palhaço' },
  { id: 'pipe', label: 'Cachimbo' },
  { id: 'cigar', label: 'Charuto' },
  { id: 'pacifier', label: 'Chupeta' },
  { id: 'eye-patch', label: 'Tapa-olho' },
  { id: 'ninja-mask', label: 'Máscara ninja' },
  { id: 'surgical-mask', label: 'Máscara cirúrgica' },
  { id: 'band-aid', label: 'Band-aid' },
  { id: 'piercing', label: 'Piercing no nariz' },
  { id: 'gold-tooth', label: 'Dente de ouro' },
  { id: 'lipstick', label: 'Batom' },
] as const satisfies readonly CatalogItem[];

/** Paleta sugerida no editor (o jogador também pode escolher qualquer cor). */
export const BODY_COLORS = [
  '#e63946',
  '#f4a261',
  '#e9c46a',
  '#2a9d8f',
  '#06d6a0',
  '#118ab2',
  '#3a86ff',
  '#8338ec',
  '#ff006e',
  '#fb5607',
  '#8d6e63',
  '#f1faee',
  '#6c757d',
  '#1d1d1d',
] as const;

export type ExpressionId = (typeof EXPRESSIONS)[number]['id'];
export type HatId = (typeof HATS)[number]['id'];
export type FaceAccessoryId = (typeof FACE_ACCESSORIES)[number]['id'];

/** Extrai os ids de uma lista do catálogo como tupla (usado nos schemas). */
export function idsOf<const T extends readonly CatalogItem[]>(
  items: T,
): [T[number]['id'], ...T[number]['id'][]] {
  return items.map((item) => item.id) as [T[number]['id'], ...T[number]['id'][]];
}
