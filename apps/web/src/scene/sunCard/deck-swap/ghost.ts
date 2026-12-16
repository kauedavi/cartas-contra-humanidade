import { centerGlow } from '../background';
import { alpha, glow, noGlow, type Point } from '../kit';
import { HEAD_CENTER, HEAD_RADIUS, LILAC, SPIRIT } from './colors';
import { paintSpark } from './sparks';

/** Cabeça do fantasma: esfera escura com aro ciano e rachaduras elétricas perto da borda. */

/** Rachaduras (em relação ao centro da cabeça), seguindo a borda de cima. */
const CRACKS: readonly (readonly Point[])[] = [
  [
    [-120, -64],
    [-94, -74],
    [-80, -92],
    [-62, -95],
    [-36, -117],
  ],
  [
    [-94, -74],
    [-104, -42],
    [-114, -21],
    [-107, 0],
  ],
  [
    [48, -112],
    [62, -92],
    [82, -85],
    [90, -64],
    [105, -50],
    [111, -29],
    [118, 0],
  ],
  [
    [-30, -112],
    [-9, -117],
    [20, -109],
    [48, -112],
  ],
];
const CRACK_SEED = 31;

function ring(ctx: CanvasRenderingContext2D, radius: number, width: number, color: string) {
  const [cx, cy] = HEAD_CENTER;
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
}

function paintSphere(ctx: CanvasRenderingContext2D) {
  const [cx, cy] = HEAD_CENTER;
  const r = HEAD_RADIUS;
  const sphere = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
  sphere.addColorStop(0, '#1B1C46');
  sphere.addColorStop(0.62, '#201A4F');
  sphere.addColorStop(0.76, '#2B1A57');
  sphere.addColorStop(0.87, '#492C8A');
  sphere.addColorStop(0.96, '#7F6CCB');
  sphere.addColorStop(1, '#97FDF3');
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = sphere;
  ctx.fill();
  ctx.clip();
  centerGlow(ctx, [cx - 40, cy - 70], 110, LILAC.light, 0.08);
  centerGlow(ctx, [cx, cy - 20], 70, SPIRIT.hex, 0.08);
  ctx.restore();
}

/** Esfera com halo, aro de neon e rachaduras. */
export function paintGhostHead(ctx: CanvasRenderingContext2D): void {
  centerGlow(ctx, HEAD_CENTER, HEAD_RADIUS * 1.35, SPIRIT.hex, 0.3);
  paintSphere(ctx);
  ctx.save();
  ring(ctx, HEAD_RADIUS + 5, 2.5, alpha(LILAC.light, 0.45));
  glow(ctx, SPIRIT.hex, 24);
  ring(ctx, HEAD_RADIUS, 5, '#8FFCF2');
  noGlow(ctx);
  ring(ctx, HEAD_RADIUS - 0.5, 1.6, '#EFFFFE');
  ctx.translate(HEAD_CENTER[0], HEAD_CENTER[1]);
  CRACKS.forEach((crack, index) =>
    paintSpark(ctx, crack, CRACK_SEED + index, {
      color: '#D88CFF',
      width: 2.2,
      roughness: 0.3,
      branches: 3,
    }),
  );
  ctx.restore();
}
