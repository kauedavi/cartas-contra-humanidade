import { centerGlow, paintRays } from '../background';
import { CENTER, INK, alpha, glow, noGlow, polyPath, seeded, type Point } from '../kit';
import { paintSparkle } from '../ornaments';
import { GOLD, type Palette } from '../palette';
import { TAU, polar } from './geometry';
import { FIRE, ORBIT_BLUE } from './theme';

/**
 * A marca de cada pacote no centro da carta (seção 2.7): o anel dourado do eclipse em volta do
 * símbolo, a estrela explodindo do Supernova (com raios saindo da lente) e o anel orbital que
 * atravessa a carta do Órbita.
 */

/* ---------- Eclipse ---------- */

export const ECLIPSE_RADIUS = 150;

function circlePath(ctx: CanvasRenderingContext2D, [x, y]: Point, radius: number) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
}

/** Eclipse total: disco escuro, coroa dourada e o "anel de diamante" brilhando na borda. */
export function paintEclipse(
  ctx: CanvasRenderingContext2D,
  at: Point = CENTER,
  radius = ECLIPSE_RADIUS,
): void {
  const [cx, cy] = at;
  ctx.save();
  const halo = ctx.createRadialGradient(cx, cy, radius * 0.85, cx, cy, radius * 1.8);
  halo.addColorStop(0, alpha(GOLD.light, 0.95));
  halo.addColorStop(0.18, alpha(GOLD.hex, 0.7));
  halo.addColorStop(0.5, alpha(GOLD.dark, 0.25));
  halo.addColorStop(1, alpha(GOLD.dark, 0));
  ctx.fillStyle = halo;
  circlePath(ctx, at, radius * 1.8);
  ctx.fill();
  paintRays(ctx, at, 40, GOLD.light, 0.4, radius * 2.2);
  const moon = ctx.createRadialGradient(
    cx - radius * 0.3,
    cy - radius * 0.35,
    radius * 0.1,
    cx,
    cy,
    radius,
  );
  moon.addColorStop(0, '#231c3d');
  moon.addColorStop(1, '#030208');
  ctx.fillStyle = moon;
  circlePath(ctx, at, radius);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = INK;
  circlePath(ctx, at, radius + 4);
  ctx.stroke();
  glow(ctx, GOLD.hex, 26);
  ctx.lineWidth = 6;
  ctx.strokeStyle = GOLD.light;
  circlePath(ctx, at, radius + 1);
  ctx.stroke();
  noGlow(ctx);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.strokeStyle = alpha(GOLD.light, 0.28);
  circlePath(ctx, at, radius * 0.88);
  ctx.stroke();
  ctx.restore();
  const diamond = polar(at, radius + 2, -Math.PI / 4);
  centerGlow(ctx, diamond, radius * 0.45, '#ffffff', 0.85);
  paintSparkle(ctx, diamond, radius * 0.3, GOLD.light);
}

/* ---------- Supernova ---------- */

const BURST_SPIKES = 18;
const SHARDS = 14;

/** Raios de fogo saindo da lente e invadindo os cantos (pintados antes das bordas da lente). */
export function paintSupernovaRays(ctx: CanvasRenderingContext2D): void {
  paintRays(ctx, CENTER, 36, FIRE.light, 0.5, 640);
}

/** Estrela explodindo atrás do símbolo: miolo na cor da carta, pontas de fogo e estilhaços. */
export function paintSupernovaBurst(
  ctx: CanvasRenderingContext2D,
  palette: Palette,
  at: Point = CENTER,
  radius = 200,
): void {
  const random = seeded(91);
  const [cx, cy] = at;
  centerGlow(ctx, at, radius * 1.3, FIRE.light, 0.55);
  const points = Array.from({ length: BURST_SPIKES * 2 }, (_, i): Point => {
    const reach = i % 2 === 0 ? 0.7 + random() * 0.3 : 0.36 + random() * 0.1;
    return polar(at, radius * reach, (i / (BURST_SPIKES * 2)) * TAU - Math.PI / 2);
  });
  const burst = polyPath(points);
  const fill = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  fill.addColorStop(0, '#ffffff');
  fill.addColorStop(0.3, palette.light);
  fill.addColorStop(0.65, palette.hex);
  fill.addColorStop(1, FIRE.hex);
  ctx.save();
  glow(ctx, FIRE.light, 34);
  ctx.fillStyle = fill;
  ctx.fill(burst);
  noGlow(ctx);
  ctx.lineJoin = 'miter';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke(burst);
  glow(ctx, FIRE.light, 10);
  for (let index = 0; index < SHARDS; index += 1) {
    const angle = random() * TAU;
    const base = polar(at, radius * (1.02 + random() * 0.32), angle);
    const size = 6 + random() * 9;
    const side = (sign: number) => polar(base, size * 0.5, angle + (sign * Math.PI) / 2);
    ctx.fillStyle = random() > 0.5 ? FIRE.light : '#ffffff';
    ctx.fill(polyPath([polar(base, size * 1.6, angle), side(1), side(-1)]));
  }
  ctx.restore();
}

/* ---------- Órbita ---------- */

const RING = { rx: 300, ry: 92, tilt: -0.42 } as const;

function paintMoon(ctx: CanvasRenderingContext2D, [x, y]: Point, radius: number) {
  const body = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.35, 0, x, y, radius);
  body.addColorStop(0, '#ffffff');
  body.addColorStop(0.5, ORBIT_BLUE.light);
  body.addColorStop(1, ORBIT_BLUE.hex);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  glow(ctx, ORBIT_BLUE.light, 16);
  ctx.fillStyle = body;
  ctx.fill();
  noGlow(ctx);
}

/**
 * Metade do anel orbital que atravessa a carta: a de trás (em cima) vai antes do símbolo e a
 * da frente (embaixo) depois, como o anel de um planeta. Cada metade leva uma lua.
 */
export function paintOrbitRing(ctx: CanvasRenderingContext2D, half: 'back' | 'front'): void {
  const isFront = half === 'front';
  const start = isFront ? 0 : Math.PI;
  ctx.save();
  ctx.translate(CENTER[0], CENTER[1]);
  ctx.rotate(RING.tilt);
  ctx.globalAlpha = isFront ? 1 : 0.8;
  ctx.lineCap = 'round';
  const outer = new Path2D();
  outer.ellipse(0, 0, RING.rx, RING.ry, 0, start, start + Math.PI);
  ctx.strokeStyle = alpha(INK, 0.7);
  ctx.lineWidth = 15;
  ctx.stroke(outer);
  glow(ctx, ORBIT_BLUE.hex, 22);
  ctx.strokeStyle = ORBIT_BLUE.light;
  ctx.lineWidth = 7;
  ctx.stroke(outer);
  noGlow(ctx);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.stroke(outer);
  const inner = new Path2D();
  inner.ellipse(0, 0, RING.rx * 0.9, RING.ry * 0.84, 0, start, start + Math.PI);
  ctx.strokeStyle = alpha(ORBIT_BLUE.light, 0.55);
  ctx.lineWidth = 2;
  ctx.stroke(inner);
  const moonAngle = isFront ? 0.62 : Math.PI + 1.15;
  const moon: Point = [Math.cos(moonAngle) * RING.rx, Math.sin(moonAngle) * RING.ry];
  paintMoon(ctx, moon, isFront ? 17 : 11);
  ctx.restore();
}
