import { INK, alpha, glow, noGlow, polyPath, type Point } from '../kit';
import { paintSparkle } from '../ornaments';
import { GOLD } from '../palette';
import { TAU, star } from './geometry';
import { FIRE, ORBIT_BLUE, type PackId } from './theme';

/**
 * Selo pequeno do pacote, nos cantos: diz de que pacote é a carta mesmo com a mão em leque
 * (só o canto aparece). Eclipse: disco escuro com a coroa dourada; Supernova: estrela
 * explodindo; Órbita: planeta com anel.
 */
export function paintPackBadge(
  ctx: CanvasRenderingContext2D,
  pack: PackId,
  at: Point,
  size: number,
): void {
  switch (pack) {
    case 'eclipse':
      return paintEclipseBadge(ctx, at, size / 2);
    case 'supernova':
      return paintNovaBadge(ctx, at, size / 2);
    case 'orbit':
      return paintOrbitBadge(ctx, at, size / 2);
  }
}

function disc(ctx: CanvasRenderingContext2D, [x, y]: Point, radius: number) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
}

function paintEclipseBadge(ctx: CanvasRenderingContext2D, [x, y]: Point, r: number) {
  ctx.save();
  glow(ctx, GOLD.hex, 14);
  ctx.fillStyle = GOLD.light;
  disc(ctx, [x, y], r);
  ctx.fill();
  noGlow(ctx);
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // A lua cobre quase todo o sol: sobra um crescente de luz em cima, à direita.
  ctx.fillStyle = '#05030c';
  disc(ctx, [x - r * 0.12, y + r * 0.1], r * 0.8);
  ctx.fill();
  ctx.restore();
  paintSparkle(ctx, [x + r * 0.68, y - r * 0.68], r * 0.55, GOLD.light);
}

function paintNovaBadge(ctx: CanvasRenderingContext2D, [x, y]: Point, r: number) {
  const burst = polyPath(star(8, r * 1.1, r * 0.45, [x, y]));
  const fill = ctx.createRadialGradient(x, y, 0, x, y, r * 1.1);
  fill.addColorStop(0, '#ffffff');
  fill.addColorStop(0.4, FIRE.light);
  fill.addColorStop(1, FIRE.hex);
  ctx.save();
  ctx.lineJoin = 'miter';
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke(burst);
  glow(ctx, FIRE.hex, 14);
  ctx.fillStyle = fill;
  ctx.fill(burst);
  ctx.restore();
}

function orbitArc(ctx: CanvasRenderingContext2D, [x, y]: Point, r: number, isFront: boolean) {
  const start = isFront ? 0 : Math.PI;
  const path = new Path2D();
  path.ellipse(x, y, r * 1.15, r * 0.36, -0.42, start, start + Math.PI);
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.stroke(path);
  glow(ctx, ORBIT_BLUE.hex, 10);
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = ORBIT_BLUE.light;
  ctx.stroke(path);
  noGlow(ctx);
}

function paintOrbitBadge(ctx: CanvasRenderingContext2D, [x, y]: Point, r: number) {
  ctx.save();
  orbitArc(ctx, [x, y], r, false);
  const planet = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, 0, x, y, r * 0.62);
  planet.addColorStop(0, '#ffffff');
  planet.addColorStop(0.45, ORBIT_BLUE.light);
  planet.addColorStop(1, ORBIT_BLUE.hex);
  disc(ctx, [x, y], r * 0.62);
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = planet;
  ctx.fill();
  orbitArc(ctx, [x, y], r, true);
  ctx.restore();
}

/** Selo das cores apagado (Apagão Solar): a cor escolhida fica escondida. */
export function paintHiddenColorPie(
  ctx: CanvasRenderingContext2D,
  [x, y]: Point,
  radius: number,
): void {
  ctx.save();
  ctx.fillStyle = INK;
  disc(ctx, [x, y], radius + 6);
  ctx.fill();
  ctx.fillStyle = '#1b1d33';
  disc(ctx, [x, y], radius);
  ctx.fill();
  ctx.strokeStyle = alpha('#8a90b8', 0.6);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - radius, y);
  ctx.lineTo(x + radius, y);
  ctx.moveTo(x, y - radius);
  ctx.lineTo(x, y + radius);
  ctx.stroke();
  ctx.restore();
}
