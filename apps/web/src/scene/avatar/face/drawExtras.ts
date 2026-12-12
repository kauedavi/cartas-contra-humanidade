import { FACE_LAYOUT } from '../dimensions';
import { starPath } from './drawEyes';
import type { FaceExtra } from './expressionFaces';
import { FACE_COLORS, LINE_WIDTH } from './palette';

/** Detalhes que completam a expressão: lágrimas, rubor, veia saltando, "zzz"... */

const EYE_Y = FACE_LAYOUT.eyeY;
const SPREAD = FACE_LAYOUT.eyeSpread;
const R = FACE_LAYOUT.eyeRadius;
const SIDES = [-1, 1] as const;

export function drawExtra(ctx: CanvasRenderingContext2D, extra: FaceExtra, ink: string): void {
  ctx.save();
  ctx.lineWidth = LINE_WIDTH;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  paint(ctx, extra, ink);
  ctx.restore();
}

function paint(ctx: CanvasRenderingContext2D, extra: FaceExtra, ink: string): void {
  switch (extra) {
    case 'tears':
      for (const side of SIDES) drop(ctx, 0.5 + side * (SPREAD + R * 1.1), EYE_Y + R * 0.9, 0.022);
      return;
    case 'tear-streams':
      ctx.fillStyle = FACE_COLORS.tear;
      for (const side of SIDES) {
        const x = 0.5 + side * SPREAD;
        ctx.beginPath();
        ctx.roundRect(x - 0.016, EYE_Y + R * 0.3, 0.032, 0.3, 0.016);
        ctx.fill();
      }
      return;
    case 'blush':
      ctx.fillStyle = FACE_COLORS.blush;
      ctx.globalAlpha = 0.45;
      for (const side of SIDES) {
        ctx.beginPath();
        ctx.ellipse(0.5 + side * 0.24, 0.58, 0.065, 0.035, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    case 'vein':
      return vein(ctx, 0.76, 0.2);
    case 'sweat':
      return drop(ctx, 0.2, 0.3, 0.03);
    case 'zzz':
      ctx.strokeStyle = ink;
      zigzag(ctx, 0.72, 0.2, 0.05);
      zigzag(ctx, 0.82, 0.1, 0.035);
      return;
    case 'sparkles':
      ctx.fillStyle = FACE_COLORS.star;
      for (const [x, y, size] of [
        [0.15, 0.2, 0.04],
        [0.86, 0.26, 0.035],
        [0.8, 0.12, 0.025],
      ] as const) {
        starPath(ctx, x, y, size, size * 0.3, 4);
        ctx.fill();
      }
      return;
  }
}

/** Gota (lágrima ou suor) com a ponta para cima. */
function drop(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y - size * 1.6);
  ctx.quadraticCurveTo(x + size, y, x, y + size);
  ctx.quadraticCurveTo(x - size, y, x, y - size * 1.6);
  ctx.fillStyle = FACE_COLORS.tear;
  ctx.fill();
}

/** Marca de raiva dos desenhos japoneses: quatro arcos em cruz. */
function vein(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const size = 0.04;
  ctx.strokeStyle = FACE_COLORS.vein;
  ctx.lineWidth = LINE_WIDTH * 1.3;
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const cx = x + Math.cos(angle) * size;
    const cy = y + Math.sin(angle) * size;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.7, angle + Math.PI * 0.75, angle + Math.PI * 1.25);
    ctx.stroke();
  }
}

/** Letra "Z" desenhada com três traços. */
function zigzag(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + size, y);
  ctx.lineTo(x, y + size);
  ctx.lineTo(x + size, y + size);
  ctx.stroke();
}
