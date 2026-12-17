import {
  CARD_H,
  CARD_W,
  CENTER,
  INK,
  alpha,
  glow,
  noGlow,
  offsetLine,
  polyPath,
  sampleCubic,
  seeded,
  withKink,
  type Point,
} from './kit';
import type { Palette } from './palette';

/** Fundo das cartas: moldura, painel, brilho com raios, lente diagonal, céu estrelado. */

/** Raio dos cantos da moldura (também usado pelas molduras dos pacotes). */
export const FRAME_RADIUS = 40;
const PANEL = { x: 18, y: 18, w: CARD_W - 36, h: CARD_H - 36, radius: 28 } as const;

/* ---------- Lente diagonal ---------- */

const reflect = ([x, y]: Point): Point => [CARD_W - x, CARD_H - y];
/** Borda de cima/esquerda da lente: sai do topo e desce em curva até o canto de baixo à esquerda. */
const LENS_SMOOTH = sampleCubic(
  [
    [CARD_W * 0.45, -14],
    [89, 192],
    [9, 419],
    [-14, CARD_H * 0.95],
  ],
  60,
);
const LENS_TOP = withKink(LENS_SMOOTH, 14, 21, 30, CENTER);
const LENS_EDGES = [
  { line: LENS_TOP, smooth: LENS_SMOOTH },
  { line: LENS_TOP.map(reflect), smooth: LENS_SMOOTH.map(reflect) },
];
/** Regiões fora da lente: os cantos de cima à esquerda e de baixo à direita (onde ficam os índices). */
const OUTER_REGIONS: readonly { readonly points: readonly Point[]; readonly corner: Point }[] = [
  { points: [[-40, -40], ...LENS_TOP], corner: [0, 0] },
  { points: [[CARD_W + 40, CARD_H + 40], ...LENS_TOP.map(reflect)], corner: [CARD_W, CARD_H] },
];

export function paintFrame(ctx: CanvasRenderingContext2D): void {
  const gradient = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  gradient.addColorStop(0, '#2b2560');
  gradient.addColorStop(0.5, '#161236');
  gradient.addColorStop(1, '#0a0820');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.roundRect(0, 0, CARD_W, CARD_H, FRAME_RADIUS);
  ctx.fill();
  ctx.strokeStyle = 'rgb(255 255 255 / 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(1.5, 1.5, CARD_W - 3, CARD_H - 3, FRAME_RADIUS - 1.5);
  ctx.stroke();
}

export function panelPath(inset = 0): Path2D {
  const path = new Path2D();
  path.roundRect(
    PANEL.x + inset,
    PANEL.y + inset,
    PANEL.w - inset * 2,
    PANEL.h - inset * 2,
    Math.max(6, PANEL.radius - inset),
  );
  return path;
}

/** Pinta só dentro do painel (a moldura escura fica de fora). */
export function withPanel(ctx: CanvasRenderingContext2D, paint: () => void): void {
  ctx.save();
  ctx.clip(panelPath());
  paint();
  ctx.restore();
}

export const PANEL_INSET = PANEL.x;

export function paintPanelBorder(ctx: CanvasRenderingContext2D, palette: Palette): void {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.stroke(panelPath(-2));
  glow(ctx, palette.hex, 16);
  ctx.strokeStyle = palette.light;
  ctx.lineWidth = 5;
  ctx.stroke(panelPath(1.5));
  noGlow(ctx);
  ctx.strokeStyle = 'rgb(255 255 255 / 0.75)';
  ctx.lineWidth = 1.5;
  ctx.stroke(panelPath(1.5));
  ctx.strokeStyle = alpha(INK, 0.45);
  ctx.lineWidth = 3;
  ctx.stroke(panelPath(7));
  ctx.restore();
}

/** Raios de sol saindo de `at`, alternando grossos e finos e sumindo para fora. */
export function paintRays(
  ctx: CanvasRenderingContext2D,
  at: Point,
  count: number,
  color: string,
  strength: number,
  reach = 560,
): void {
  const [cx, cy] = at;
  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, reach);
  gradient.addColorStop(0, alpha(color, strength));
  gradient.addColorStop(0.6, alpha(color, strength * 0.35));
  gradient.addColorStop(1, alpha(color, 0));
  ctx.save();
  ctx.fillStyle = gradient;
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2;
    const half = (Math.PI / count) * (index % 2 === 0 ? 0.5 : 0.18);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle - half) * reach * 2, cy + Math.sin(angle - half) * reach * 2);
    ctx.lineTo(cx + Math.cos(angle + half) * reach * 2, cy + Math.sin(angle + half) * reach * 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function paintGlowBackground(ctx: CanvasRenderingContext2D, palette: Palette): void {
  const [cx, cy] = CENTER;
  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, 480);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(0.1, palette.light);
  gradient.addColorStop(0.38, palette.hex);
  gradient.addColorStop(0.78, palette.dark);
  gradient.addColorStop(1, palette.deep);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  paintRays(ctx, CENTER, 48, '#ffffff', 0.28);
}

/** Listras finas na diagonal, com pequenas quebras, paralelas à lente. */
function paintStreaks(ctx: CanvasRenderingContext2D, color: string, seed: number): void {
  const random = seeded(seed);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineJoin = 'miter';
  for (let k = -8; k < 14; k += 1) {
    const x0 = k * 44 + random() * 18;
    const points: Point[] = [[x0, CARD_H + 30]];
    for (let step = 1; step <= 5; step += 1) {
      const t = step / 5;
      points.push([x0 + t * 440 + (random() - 0.5) * 22, CARD_H + 30 - t * (CARD_H + 60)]);
    }
    ctx.globalAlpha = 0.06 + random() * 0.18;
    ctx.lineWidth = 1.2 + random() * 2.8;
    ctx.stroke(polyPath(points, false));
  }
  ctx.restore();
}

export function paintOuterRegions(
  ctx: CanvasRenderingContext2D,
  tint: string,
  streakColor: string,
  seed: number,
  strength = 1,
): void {
  for (const { points, corner } of OUTER_REGIONS) {
    ctx.save();
    ctx.clip(polyPath(points));
    const gradient = ctx.createRadialGradient(corner[0], corner[1], 0, corner[0], corner[1], 430);
    gradient.addColorStop(0, alpha(tint, 0.78 * strength));
    gradient.addColorStop(1, alpha(tint, 0.42 * strength));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
    paintStreaks(ctx, streakColor, seed);
    ctx.restore();
  }
}

/** Bordas da lente: faixa escura, linha paralela fina e tubo de neon com a quebra em raio. */
export function paintLensEdges(ctx: CanvasRenderingContext2D, palette: Palette): void {
  for (const { line, smooth } of LENS_EDGES) {
    const edge = polyPath(line, false);
    const inner = polyPath(offsetLine(smooth, 22, CENTER), false);
    ctx.save();
    ctx.lineJoin = 'miter';
    ctx.miterLimit = 4;
    ctx.strokeStyle = alpha(INK, 0.5);
    ctx.lineWidth = 30;
    ctx.stroke(edge);
    ctx.strokeStyle = alpha(palette.light, 0.6);
    ctx.lineWidth = 3;
    ctx.stroke(inner);
    glow(ctx, palette.light, 26);
    ctx.strokeStyle = palette.light;
    ctx.lineWidth = 13;
    ctx.stroke(edge);
    noGlow(ctx);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4.5;
    ctx.stroke(edge);
    ctx.restore();
  }
}

export function paintVignette(ctx: CanvasRenderingContext2D): void {
  const gradient = ctx.createRadialGradient(
    CARD_W / 2,
    CARD_H / 2,
    180,
    CARD_W / 2,
    CARD_H / 2,
    470,
  );
  gradient.addColorStop(0, 'rgb(4 2 18 / 0)');
  gradient.addColorStop(1, 'rgb(4 2 18 / 0.42)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
}

/** Reflexo suave de "carta plastificada" vindo do canto de cima. */
export function paintGloss(ctx: CanvasRenderingContext2D): void {
  const gradient = ctx.createLinearGradient(0, 0, CARD_W * 0.55, CARD_H * 0.55);
  gradient.addColorStop(0, 'rgb(255 255 255 / 0.14)');
  gradient.addColorStop(0.5, 'rgb(255 255 255 / 0.03)');
  gradient.addColorStop(1, 'rgb(255 255 255 / 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
}

export function centerGlow(
  ctx: CanvasRenderingContext2D,
  at: Point,
  radius: number,
  color: string,
  strength = 0.75,
): void {
  const [cx, cy] = at;
  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  gradient.addColorStop(0, alpha(color, strength));
  gradient.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
}
