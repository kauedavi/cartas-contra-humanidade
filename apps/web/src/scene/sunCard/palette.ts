import { INK, polyPath, type Point } from './kit';

/** As quatro cores do SUN (decisão U0), na ordem das fatias do coringa. */
export type SunColor = 'cyan' | 'pink' | 'yellow' | 'purple';
export const SUN_COLORS: readonly SunColor[] = ['cyan', 'pink', 'yellow', 'purple'];

/** Tons de uma cor: o neon, um claro (brilho), um escuro (sombra) e um bem fundo. */
export interface Palette {
  readonly hex: string;
  readonly light: string;
  readonly dark: string;
  readonly deep: string;
}

/** Ícone desenhado em unidades (cabe num quadrado de 1 × 1 centrado em 0, 0). */
export type IconPaths = readonly Path2D[];

export const COLOR_PALETTES: Readonly<Record<SunColor, Palette>> = {
  cyan: { hex: '#22D3EE', light: '#C2F8FF', dark: '#0A6A8A', deep: '#06304D' },
  pink: { hex: '#FF2E88', light: '#FFC6DF', dark: '#A0124F', deep: '#4D0628' },
  yellow: { hex: '#FFC300', light: '#FFF4B0', dark: '#B86A00', deep: '#5E3300' },
  purple: { hex: '#9B5DE5', light: '#E6D2FF', dark: '#4E1C93', deep: '#230B4A' },
};
export const GOLD: Palette = { hex: '#FFB627', light: '#FFF0B8', dark: '#B05A00', deep: '#4A2300' };
export const SUN_ORANGE: Palette = {
  hex: '#FF8A00',
  light: '#FFE08A',
  dark: '#C24A00',
  deep: '#4A1A00',
};
export const WHITE: Palette = {
  hex: '#FFFFFF',
  light: '#FFFFFF',
  dark: '#9A96C8',
  deep: '#0B0826',
};

/* ---------- Ícones das cores (para daltônicos, RUV-6) ---------- */

function heart(): IconPaths {
  const path = new Path2D();
  path.moveTo(0, 0.44);
  path.bezierCurveTo(-0.2, 0.28, -0.5, 0.08, -0.5, -0.15);
  path.bezierCurveTo(-0.5, -0.42, -0.12, -0.5, 0, -0.22);
  path.bezierCurveTo(0.12, -0.5, 0.5, -0.42, 0.5, -0.15);
  path.bezierCurveTo(0.5, 0.08, 0.2, 0.28, 0, 0.44);
  return [path];
}

function sun(): IconPaths {
  const core = new Path2D();
  core.arc(0, 0, 0.23, 0, Math.PI * 2);
  const rays = new Path2D();
  const side = 0.13;
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * Math.PI * 2;
    rays.moveTo(Math.cos(angle) * 0.5, Math.sin(angle) * 0.5);
    rays.lineTo(Math.cos(angle + side) * 0.31, Math.sin(angle + side) * 0.31);
    rays.lineTo(Math.cos(angle - side) * 0.31, Math.sin(angle - side) * 0.31);
    rays.closePath();
  }
  return [rays, core];
}

function drop(): IconPaths {
  const path = new Path2D();
  const cy = 0.12;
  const radius = 0.36;
  path.moveTo(0, -0.5);
  path.bezierCurveTo(0.08, -0.3, radius, -0.08, radius, cy);
  path.arc(0, cy, radius, 0, Math.PI);
  path.bezierCurveTo(-radius, -0.08, -0.08, -0.3, 0, -0.5);
  return [path];
}

function star(): IconPaths {
  const points = Array.from({ length: 10 }, (_, index): Point => {
    const angle = (index / 10) * Math.PI * 2 - Math.PI / 2;
    const radius = index % 2 === 0 ? 0.52 : 0.22;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius + 0.04];
  });
  return [polyPath(points)];
}

const ICONS: Readonly<Record<SunColor, () => IconPaths>> = {
  cyan: drop,
  pink: heart,
  yellow: sun,
  purple: star,
};

/** Ícone da cor: gota, coração, sol ou estrela. */
export function colorIcon(color: SunColor): IconPaths {
  return ICONS[color]();
}

/** Desenha um ícone com contorno escuro: primeiro o contorno, depois o preenchimento. */
export function drawIcon(
  ctx: CanvasRenderingContext2D,
  icon: IconPaths,
  at: Point,
  size: number,
  fill: string,
  outline = 0.06,
): void {
  ctx.save();
  ctx.translate(at[0], at[1]);
  ctx.scale(size, size);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = outline * 2;
  for (const path of icon) ctx.stroke(path);
  ctx.fillStyle = fill;
  for (const path of icon) ctx.fill(path);
  ctx.restore();
}
