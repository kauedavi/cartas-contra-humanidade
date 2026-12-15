import { paintRays } from './background';
import { INK, alpha, glow, mix, noGlow, polyPath, type Point } from './kit';
import { boltLayers, paintShape } from './paintShape';
import { COLOR_PALETTES, SUN_COLORS, type Palette } from './palette';
import { BOLT_SHAPE } from './shapes';

/** Peças grandes do centro das cartas: o sol facetado, as cartinhas do +2/+4 e a pizza de cores. */

/** Medalhão redondo no centro do sol, com raios por dentro e aro de neon. */
function paintMedallion(
  ctx: CanvasRenderingContext2D,
  at: Point,
  radius: number,
  palette: Palette,
) {
  const [cx, cy] = at;
  ctx.save();
  const disc = ctx.createRadialGradient(
    cx - radius * 0.35,
    cy - radius * 0.35,
    radius * 0.1,
    cx,
    cy,
    radius,
  );
  disc.addColorStop(0, mix(palette.hex, palette.light, 0.35));
  disc.addColorStop(1, palette.dark);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = disc;
  ctx.fill();
  ctx.clip();
  paintRays(ctx, at, 28, '#ffffff', 0.2, radius * 1.2);
  ctx.restore();
  const ring = (r: number, width: number, color: string) => {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  };
  ctx.save();
  ring(radius + 2, 12, INK);
  glow(ctx, palette.light, 18);
  ring(radius, 6, palette.light);
  noGlow(ctx);
  ring(radius - 11, 2, alpha(palette.light, 0.55));
  ctx.restore();
}

/** Sol pontudo facetado: cada ponta tem um lado claro e um lado em sombra. */
export function paintSunburst(
  ctx: CanvasRenderingContext2D,
  at: Point,
  radius: number,
  palette: Palette,
  spikes = 16,
): void {
  const [cx, cy] = at;
  const halo = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius * 1.4);
  halo.addColorStop(0, alpha(palette.light, 0.95));
  halo.addColorStop(0.5, alpha(palette.light, 0.32));
  halo.addColorStop(1, alpha(palette.light, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.4, 0, Math.PI * 2);
  ctx.fill();

  const step = (Math.PI * 2) / spikes;
  const pointAt = (angle: number, distance: number): Point => [
    cx + Math.cos(angle) * distance,
    cy + Math.sin(angle) * distance,
  ];
  const angleOf = (index: number) => index * step - Math.PI / 2;
  const tips = Array.from({ length: spikes }, (_, i) =>
    pointAt(angleOf(i), i % 2 === 0 ? radius : radius * 0.76),
  );
  const valleys = Array.from({ length: spikes }, (_, i) =>
    pointAt(angleOf(i) + step / 2, radius * 0.56),
  );
  const bases = Array.from({ length: spikes }, (_, i) => pointAt(angleOf(i), radius * 0.3));
  const outline = polyPath(tips.flatMap((tip, i) => [tip, valleys[i] ?? tip]));

  ctx.save();
  glow(ctx, palette.light, 34);
  ctx.fillStyle = palette.hex;
  ctx.fill(outline);
  noGlow(ctx);
  const lit = mix(palette.hex, palette.light, 0.75);
  const shade = mix(palette.hex, palette.dark, 0.2);
  tips.forEach((tip, i) => {
    const base = bases[i] ?? tip;
    const left = valleys[(i + spikes - 1) % spikes] ?? tip;
    const right = valleys[i] ?? tip;
    ctx.fillStyle = lit;
    ctx.fill(polyPath([base, left, tip]));
    ctx.fillStyle = shade;
    ctx.fill(polyPath([base, tip, right]));
  });
  ctx.lineJoin = 'miter';
  ctx.strokeStyle = palette.deep;
  ctx.lineWidth = 4;
  ctx.stroke(outline);
  ctx.strokeStyle = alpha(palette.deep, 0.35);
  ctx.lineWidth = 1.5;
  tips.forEach((tip, i) => {
    ctx.beginPath();
    ctx.moveTo(...pointAt(angleOf(i), radius * 0.46));
    ctx.lineTo(...tip);
    ctx.stroke();
  });
  ctx.restore();
  paintMedallion(ctx, at, radius * 0.48, palette);
}

interface MiniCardPlacement {
  readonly at: Point;
  readonly width: number;
  readonly height: number;
  readonly rotation: number;
}

/** Cartinha com um raio no meio (usada no +2 e no +4). */
export function paintMiniCard(
  ctx: CanvasRenderingContext2D,
  { at, width: w, height: h, rotation }: MiniCardPlacement,
  palette: Palette,
): void {
  const r = w * 0.14;
  ctx.save();
  ctx.translate(at[0], at[1]);
  ctx.rotate(rotation);
  ctx.save();
  ctx.shadowColor = 'rgb(0 0 0 / 0.55)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.roundRect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12, r + 6);
  ctx.fill();
  ctx.restore();

  const body = new Path2D();
  body.roundRect(-w / 2, -h / 2, w, h, r);
  const gradient = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  gradient.addColorStop(0, palette.light);
  gradient.addColorStop(0.3, palette.hex);
  gradient.addColorStop(1, palette.dark);
  ctx.fillStyle = gradient;
  ctx.fill(body);
  ctx.save();
  ctx.clip(body);
  paintRays(ctx, [0, 0], 20, '#ffffff', 0.18, h);
  ctx.fillStyle = 'rgb(255 255 255 / 0.16)';
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2);
  ctx.lineTo(w * 0.15, -h / 2);
  ctx.lineTo(-w / 2, h * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  glow(ctx, palette.light, 10);
  ctx.strokeStyle = palette.light;
  ctx.lineWidth = 5;
  ctx.stroke(body);
  ctx.restore();
  const inner = new Path2D();
  inner.roundRect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24, r * 0.6);
  ctx.strokeStyle = alpha(palette.light, 0.55);
  ctx.lineWidth = 2.5;
  ctx.stroke(inner);
  paintShape(ctx, BOLT_SHAPE, { at: [0, 0], size: h * 0.56 }, boltLayers(palette, 0.09));
  ctx.restore();
}

/** Disco dividido nas quatro cores (índice do coringa). */
export function paintColorPie(ctx: CanvasRenderingContext2D, at: Point, radius: number): void {
  const [cx, cy] = at;
  ctx.save();
  glow(ctx, '#ffffff', 14);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 7, 0, Math.PI * 2);
  ctx.fill();
  noGlow(ctx);
  SUN_COLORS.forEach((color, index) => {
    const palette = COLOR_PALETTES[color];
    const start = -Math.PI / 2 + (index * Math.PI) / 2;
    const gradient = ctx.createRadialGradient(
      cx - radius * 0.3,
      cy - radius * 0.3,
      0,
      cx,
      cy,
      radius,
    );
    gradient.addColorStop(0, palette.light);
    gradient.addColorStop(1, palette.hex);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, start, start + Math.PI / 2);
    ctx.closePath();
    ctx.fill();
  });
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgb(255 255 255 / 0.3)';
  ctx.beginPath();
  ctx.ellipse(
    cx - radius * 0.3,
    cy - radius * 0.38,
    radius * 0.45,
    radius * 0.22,
    -0.5,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.restore();
}
