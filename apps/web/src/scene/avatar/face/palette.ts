/** Cores do desenho do rosto. */
export const FACE_COLORS = {
  darkInk: '#1b1426',
  lightInk: '#f5f0ff',
  eyeWhite: '#ffffff',
  mouth: '#4a1020',
  tongue: '#ff6b8a',
  teeth: '#ffffff',
  tear: '#4cc9f0',
  blush: '#ff5d8f',
  vein: '#e5383b',
  star: '#ffd60a',
  heart: '#ff2d6f',
} as const;

/** Linha padrão do desenho, em proporção do rosto: grossa, para aparecer de longe na mesa. */
export const LINE_WIDTH = 0.032;

/** Luminância relativa de uma cor `#rrggbb` (0 = preto, 1 = branco). */
export function luminanceOf(hex: string): number {
  const value = Number.parseInt(hex.slice(1), 16);
  if (Number.isNaN(value)) return 1;
  const channel = (shift: number) => {
    const c = ((value >> shift) & 0xff) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0);
}

/** Cor do traço que aparece sobre a cor do corpo: escuro no corpo claro, claro no corpo escuro. */
export function inkFor(bodyColor: string): string {
  return luminanceOf(bodyColor) < 0.12 ? FACE_COLORS.lightInk : FACE_COLORS.darkInk;
}
