import { GOLD, type Palette } from '../palette';

/** Os três pacotes de cartas (seção 2.7), cada um com a sua identidade visual. */
export type PackId = 'eclipse' | 'supernova' | 'orbit';

/** Fogo do Supernova: o laranja e o vermelho de uma estrela explodindo. */
export const FIRE: Palette = { hex: '#FF5A1F', light: '#FFD9A0', dark: '#B81E0B', deep: '#3D0603' };
/** Azul do Órbita: o anel orbital e as luas. */
export const ORBIT_BLUE: Palette = {
  hex: '#3D8BFF',
  light: '#C4E2FF',
  dark: '#14469C',
  deep: '#041233',
};
/** Prata: espelhos, lâminas e outros detalhes claros dos símbolos. */
export const SILVER: Palette = {
  hex: '#C9D3F0',
  light: '#FFFFFF',
  dark: '#59618C',
  deep: '#1A1D3A',
};

export interface PackTheme {
  /** Degradê da moldura, de cima à esquerda para baixo à direita. */
  readonly frame: readonly [string, string, string];
  /** Fio fino por dentro da moldura. */
  readonly frameLine: string;
  /** Paleta dos detalhes do pacote e das cartas sem cor. */
  readonly accent: Palette;
  /** Tom dos cantos fora da lente (onde ficam os índices) e das listras. */
  readonly tint: string;
  readonly streak: string;
}

/**
 * Identidade de cada pacote: Eclipse com moldura preta e dourado; Supernova com moldura de fogo;
 * Órbita com moldura azul-escura.
 */
export const PACK_THEMES: Readonly<Record<PackId, PackTheme>> = {
  eclipse: {
    frame: ['#2E2716', '#0E0C09', '#000000'],
    frameLine: GOLD.light,
    accent: GOLD,
    tint: '#000000',
    streak: GOLD.light,
  },
  supernova: {
    frame: ['#FF8A1F', '#C8231A', '#4A0508'],
    frameLine: '#FFE08A',
    accent: FIRE,
    tint: '#4A0800',
    streak: '#FFB36B',
  },
  orbit: {
    frame: ['#2456B8', '#0C2560', '#030A1F'],
    frameLine: ORBIT_BLUE.light,
    accent: ORBIT_BLUE,
    tint: '#031033',
    streak: '#9CCBFF',
  },
};
